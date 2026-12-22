import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Observable, filter, map, switchMap } from 'rxjs';
import { ToastService } from '../../../../../core/services/toast.service';
import { resolveAdminFileUrl } from '../../../utils/admin-file-url';
import { formatWorkingHours } from '../../../utils/admin-time';
import { isRestaurantStatusOpen } from '../../../../../shared/utils/restaurant-open-status';
import { AdminRestaurantsService } from '../../admin-restaurants.service';
import { ConfirmModalComponent } from '../../../../../shared/components/confirm-modal/confirm-modal.component';
import { AdminMenuBySerial } from '../../models/admin-menu-by-serial.model';
import { AdminMenuDetails } from '../../models/admin-menu-details.model';
import { AdminMenuRecord } from '../../models/admin-menu-record.model';
import { AdminMenuSerialMain } from '../../models/admin-menu-serial-main.model';
import { RestaurantMediaKind } from '../../models/restaurant-media-kind.model';
import { RestaurantMediaSelection } from '../../models/restaurant-media-selection.model';
import {
  apiErrorMessage,
  createRestaurantForm,
  readFileAsDataUrl,
  restaurantFileProblem,
  restaurantRequestBody,
} from '../../restaurant-form.utils';
import { RestaurantPageStore } from '../../restaurant-page.store';
import { SlidingIndicatorDirective } from '../../../../../shared/directives/sliding-indicator.directive';
import { RestaurantFormFieldsComponent } from '../restaurant-form-fields/restaurant-form-fields.component';
import {
  RestaurantDeliveryFieldsComponent,
  restaurantDeliveryValid,
} from '../../../../dashboard/restaurant/components/restaurant-delivery-fields/restaurant-delivery-fields.component';

/**
 * Restaurant page — `/admin/restaurants/:serial/edit` (the restaurant page shell; also the
 * restaurant details page: `/admin/restaurants/:id` redirects here).
 * Header (edit icon) + tabs; the basic data tab shows the summary and app-restaurant-form-fields
 * (same design as the add page) locked as a details view — the edit icon unlocks it.
 * The other tabs are child routes in the <router-outlet>.
 * GetMenus/{serial} + GetMenu/{id} → PutMenu/{id}; logo and menu PDF are uploaded / deleted
 * immediately through their own endpoints.
 */
@Component({
  selector: 'app-restaurant-edit',
  imports: [
    SlidingIndicatorDirective,
    DecimalPipe,
    RouterLink,
    RouterOutlet,
    ConfirmModalComponent,
    RestaurantFormFieldsComponent,
    RestaurantDeliveryFieldsComponent,
  ],
  templateUrl: './restaurant-edit.component.html',
  /** Tabs and the child routes in the <router-outlet> share this store. */
  providers: [RestaurantPageStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RestaurantEditComponent implements OnInit {
  private readonly _restaurantsService = inject(AdminRestaurantsService);
  private readonly _toast = inject(ToastService);
  private readonly _router = inject(Router);

  readonly serial = inject(ActivatedRoute).snapshot.paramMap.get('serial') ?? '';
  readonly store = inject(RestaurantPageStore);

  /**
   * GetMenu / GetMenus do not return the address, so the list page passes it in the navigation
   * state. Read here because the navigation is only current while the page is being created.
   */
  private readonly _navAddress = this.readNavigationAddress();

  readonly form = createRestaurantForm(inject(FormBuilder), false);

  readonly isLoading = signal(true);
  readonly notFound = signal(false);
  readonly isSaving = signal(false);
  /** Delivery (edited by app-restaurant-delivery-fields, same as the owner dashboard). */
  readonly deliveryMethodId = signal(1);
  readonly selectedCompanyIds = signal<number[]>([]);
  readonly submitted = signal(false);
  /** Basic data tab: false = read-only details, true = the edit form. */
  readonly editing = signal(this.readNavigationState().edit === true);

  /** Restaurant info from GetMenus/{serial}. */
  readonly summary = signal<AdminMenuSerialMain | null>(null);
  readonly productsCount = signal(0);

  /** Resolved server file URLs. */
  readonly logo = signal('');
  readonly pdf = signal('');
  readonly logoBusy = signal(false);
  readonly pdfBusy = signal(false);
  /** File waiting for delete confirmation in the confirm modal. */
  readonly pendingRemove = signal<'logo' | 'pdf' | null>(null);

  /** Current URL, to know which tab (child route) is open. */
  private readonly _url = toSignal(
    this._router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this._router.url },
  );
  /** Tabs: the form (no child route), the categories pages, the albums, the orders. */
  readonly activeTab = computed<'info' | 'categories' | 'albums' | 'orders'>(() => {
    const path = this._url().split(/[?#]/)[0];
    if (/\/edit\/categories(\/|$)/.test(path)) return 'categories';
    if (/\/edit\/albums(\/|$)/.test(path)) return 'albums';
    if (/\/edit\/orders$/.test(path)) return 'orders';
    return 'info';
  });

  readonly summaryHours = computed(() => {
    const s = this.summary();
    return s ? formatWorkingHours(s.fromTime, s.toTime) : '';
  });
  readonly summaryLocation = computed(() => {
    const s = this.summary();
    return s ? [s.government_Ar, s.city_Ar].filter(Boolean).join(' - ') : '';
  });
  readonly summaryOpen = computed(() => isRestaurantStatusOpen(this.summary()));

  /** Kept from GetMenu so PutMenu does not reset it. */
  private _hasNoImage: boolean | null = null;
  private _menuId = 0;

  constructor() {
    this.store.serial.set(this.serial);
  }

  ngOnInit(): void {
    this.loadMenu();
  }

  // ---------- Header actions ----------
  /** Edit icon: opens the form on the basic data tab (or closes it). */
  toggleEdit(): void {
    if (this.activeTab() !== 'info') {
      this.editing.set(true);
      this._router.navigate(this.store.link());
      return;
    }
    if (this.editing()) this.loadMenu(); // Cancel: drop unsaved changes.
    this.editing.update((v) => !v);
  }

  // ---------- Load ----------
  private loadMenu(): void {
    this.isLoading.set(true);
    let bySerial: AdminMenuBySerial | null = null;

    this._restaurantsService
      .getMenuBySerial(this.serial)
      .pipe(
        switchMap((res) => {
          if (!res) throw new Error('not-found');
          bySerial = res;
          this.applySerial(res);
          return this._restaurantsService.getMenu(res.main.id);
        }),
      )
      .subscribe({
        next: (details) => {
          this.applyDetails(details);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.isLoading.set(false);
          if (!bySerial) {
            if (err?.message !== 'not-found') console.error('Failed to load menu:', err);
            this.notFound.set(true);
            return;
          }
          // GetMenus succeeded; only the extra fields (order condition) are missing.
          console.error('Failed to load menu details:', err);
          this._toast.warning('تعذر تحميل بعض بيانات المطعم، راجع شروط الطلب قبل الحفظ');
        },
      });
  }

  private applySerial({ main, details }: AdminMenuBySerial): void {
    this._menuId = main.id;
    this._hasNoImage = main.hasNoImage;
    this.summary.set(main);
    this.store.menuId.set(main.id);
    this.store.clientName.set(main.clientName ?? '');
    this.logo.set(resolveAdminFileUrl(main.logoURL));
    this.pdf.set(resolveAdminFileUrl(main.pdfURL));

    const categories = details ?? [];
    const subCategories = categories.flatMap((c) => c.subCategories ?? []);
    this.store.categoriesCount.set(categories.length);
    this.productsCount.set(
      subCategories.reduce((sum, s) => sum + (s.menuProducts?.length ?? 0), 0),
    );

    // governmentId before cityId: the form fields clear the city when the government changes.
    this.form.patchValue({
      governmentId: main.governmentId || null,
      cityId: main.cityId || null,
      clientName: main.clientName ?? '',
      clientName_En: main.clientName_En ?? '',
      fieldId: main.fieldId || null,
      latitude: main.latitude != null ? String(main.latitude) : '',
      longitude: main.longitude != null ? String(main.longitude) : '',
      fromTime: main.fromTime ? main.fromTime.slice(0, 5) : '',
      toTime: main.toTime ? main.toTime.slice(0, 5) : '',
      notes: main.notes ?? '',
      address: this._navAddress,
    });
  }

  private applyDetails(details: AdminMenuDetails): void {
    if (details.hasNoImage !== undefined) this._hasNoImage = details.hasNoImage;
    const method = Number(details.delivryMethod ?? details.deliverymthod);
    this.deliveryMethodId.set([1, 2, 3].includes(method) ? method : 1);
    this.selectedCompanyIds.set(
      details.deliveryCompanyIds?.length
        ? details.deliveryCompanyIds.map(Number).filter(Boolean)
        : (details.deliveryCompanies ?? []).map((c) => Number(c.deliveryCompanyId)).filter(Boolean),
    );
    this.form.patchValue({
      orderConditionId: details.orderConditionId || null,
      address_En: details.address_En ?? '',
      ...(details.address ? { address: details.address } : {}),
    });
  }

  // ---------- Save ----------
  save(): void {
    if (this.isSaving() || this.isLoading()) return;
    this.submitted.set(true);
    if (!restaurantDeliveryValid(this.deliveryMethodId(), this.selectedCompanyIds())) {
      this._toast.warning('اختر شركة توصيل واحدة على الأقل');
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this._toast.warning('يرجى ملء جميع الحقول المطلوبة بشكل صحيح');
      return;
    }

    this.isSaving.set(true);
    this._restaurantsService
      .updateMenu({
        ...restaurantRequestBody(this.form),
        id: this._menuId,
        hasNoImage: this._hasNoImage,
        // Keep the current visibility (the card switch changes it, not this form).
        isVisable: this.summary()?.isVisable ?? null,
        deliverymthod: this.deliveryMethodId(),
        deliveryCompanyIds: this.deliveryMethodId() === 1 ? [] : this.selectedCompanyIds(),
      })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this._toast.success('تم تحديث بيانات المطعم');
          this.editing.set(false);
          this.loadMenu();
        },
        error: (err) => {
          console.error('Failed to update menu:', err);
          this.isSaving.set(false);
          this._toast.error(apiErrorMessage(err, 'تعذر تحديث بيانات المطعم'));
        },
      });
  }

  // ---------- Logo / menu file (saved immediately) ----------
  async onFileSelected({ kind, file }: RestaurantMediaSelection): Promise<void> {
    if (!this.editing()) return; // Details view: files change only in edit mode.
    if (kind === 'cover') return; // No admin cover endpoint; the field is hidden on edit.
    const problem = restaurantFileProblem(kind, file);
    if (problem) {
      this._toast.warning(problem);
      return;
    }

    let dataUrl: string;
    try {
      dataUrl = await readFileAsDataUrl(file);
    } catch {
      this._toast.error('تعذر قراءة الملف');
      return;
    }

    const target = kind === 'logo' ? this.logo : this.pdf;
    const busy = kind === 'logo' ? this.logoBusy : this.pdfBusy;
    busy.set(true);
    const upload$: Observable<AdminMenuRecord> =
      kind === 'logo'
        ? this._restaurantsService.updateLogo(this._menuId, dataUrl)
        : this._restaurantsService.updatePdf(this._menuId, dataUrl);

    upload$.subscribe({
      next: (record) => {
        busy.set(false);
        const path = kind === 'logo' ? record?.logoURL : record?.pdfURL;
        if (!path) {
          this._toast.error('لم يتم حفظ الملف، حاول مرة أخرى');
          return;
        }
        target.set(resolveAdminFileUrl(path));
        this._toast.success(kind === 'logo' ? 'تم تحديث الشعار' : 'تم تحديث ملف المنيو');
      },
      error: (err) => {
        console.error('Failed to upload file:', err);
        busy.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر رفع الملف'));
      },
    });
  }

  /** Saved files are deleted on the server — ask first (confirmFileRemove runs the delete). */
  onFileRemoved(kind: RestaurantMediaKind): void {
    if (!this.editing()) return;
    if (kind !== 'cover') this.pendingRemove.set(kind);
  }

  confirmFileRemove(): void {
    const kind = this.pendingRemove();
    if (!kind) return;
    const target = kind === 'logo' ? this.logo : this.pdf;
    const busy = kind === 'logo' ? this.logoBusy : this.pdfBusy;
    if (busy()) return;

    busy.set(true);
    const delete$ =
      kind === 'logo'
        ? this._restaurantsService.deleteLogo(this._menuId)
        : this._restaurantsService.deletePdf(this._menuId);

    delete$.subscribe({
      next: () => {
        busy.set(false);
        this.pendingRemove.set(null);
        target.set('');
        this._toast.success(kind === 'logo' ? 'تم حذف الشعار' : 'تم حذف ملف المنيو');
      },
      error: (err) => {
        console.error('Failed to delete file:', err);
        busy.set(false);
        this.pendingRemove.set(null);
        this._toast.error(apiErrorMessage(err, 'تعذر حذف الملف'));
      },
    });
  }

  private readNavigationAddress(): string {
    const address = this.readNavigationState().address;
    return typeof address === 'string' ? address : '';
  }

  /** Router state from the list page: `address` (not returned by GetMenu) and `edit` (open the form). */
  private readNavigationState(): { address?: unknown; edit?: unknown } {
    const state =
      this._router.currentNavigation()?.extras.state ?? (history.state as object | null);
    return (state as { address?: unknown; edit?: unknown } | null) ?? {};
  }
}
