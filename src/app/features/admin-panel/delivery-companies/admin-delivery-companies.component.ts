import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, Subscription, debounceTime } from 'rxjs';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal/confirm-modal.component';
import { FormInputComponent } from '../../../shared/components/form-input/form-input.component';
import { LoadingButtonComponent } from '../../../shared/components/loading-button/loading-button.component';
import { SearchInputComponent } from '../../../shared/components/search-input/search-input.component';
import { SlidingIndicatorDirective } from '../../../shared/directives/sliding-indicator.directive';
import { AdminRestaurantMediaFieldComponent } from '../restaurants/components/restaurant-media-field/restaurant-media-field.component';
import { apiErrorMessage, readFileAsDataUrl } from '../restaurants/restaurant-form.utils';
import { resolveAdminFileUrl } from '../utils/admin-file-url';
import { AdminDeliveryCompaniesService } from './admin-delivery-companies.service';
import { DeliveryRequestsSectionComponent } from './components/delivery-requests-section/delivery-requests-section.component';
import { AdminDeliveryCompany } from './models/admin-delivery-company.model';
import { AdminDeliveryRequest } from './models/admin-delivery-request.model';

const PAGE_SIZE = 12;
const MAX_LOGO_MB = 5;

/**
 * Platform-admin delivery companies page — `/admin/delivery-companies`.
 * - Companies tab: GET /Admin/GetAllDeliveryCompanies, Add, Update, ToggleActive, Delete, Restore.
 * - Requests tab: GET /Admin/GetDeliveryRequests, PUT /Admin/ReviewDeliveryRequest.
 */
@Component({
  selector: 'app-admin-delivery-companies',
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    SearchInputComponent,
    ConfirmModalComponent,
    FormInputComponent,
    LoadingButtonComponent,
    SlidingIndicatorDirective,
    AdminRestaurantMediaFieldComponent,
    DeliveryRequestsSectionComponent,
  ],
  templateUrl: './admin-delivery-companies.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class AdminDeliveryCompaniesComponent {
  private readonly _service = inject(AdminDeliveryCompaniesService);
  private readonly _toast = inject(ToastService);
  private readonly _fb = inject(FormBuilder);
  private readonly _router = inject(Router);

  readonly activeTab = signal<'companies' | 'requests'>('companies');

  // ---------- Companies state ----------
  readonly companies = signal<AdminDeliveryCompany[]>([]);
  readonly itemsCount = signal(0);
  readonly totalPages = signal(1);
  readonly page = signal(1);
  readonly search = signal('');
  readonly activeFilter = signal<boolean | null>(null);
  readonly isLoading = signal(true);
  readonly error = signal<string | null>(null);
  readonly brokenLogos = signal<ReadonlySet<number>>(new Set());

  readonly togglingId = signal<number | null>(null);
  readonly deletingId = signal<number | null>(null);
  readonly restoringId = signal<number | null>(null);
  readonly pendingDelete = signal<AdminDeliveryCompany | null>(null);

  // ---------- Requests state ----------
  readonly requests = signal<AdminDeliveryRequest[]>([]);
  readonly isLoadingRequests = signal(true);
  readonly requestsError = signal<string | null>(null);
  readonly reviewingId = signal<number | null>(null);
  readonly pendingReview = signal<AdminDeliveryRequest | null>(null);

  // ---------- Add / Edit modal ----------
  readonly formOpen = signal(false);
  readonly editingCompany = signal<AdminDeliveryCompany | null>(null);
  readonly saving = signal(false);
  readonly logoPreview = signal('');
  readonly logoDataUrl = signal('');

  readonly customErrors = {
    password: {
      minlength: 'يجب ألا تقل كلمة المرور عن 6 أحرف',
    },
    integrationType: {
      min: 'أدخل رقماً صحيحاً (0 أو أكثر)',
    },
  };

  readonly form = this._fb.nonNullable.group({
    nameAr: ['', [Validators.required, Validators.minLength(2)]],
    nameEn: ['', [Validators.required, Validators.minLength(2)]],
    userName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.minLength(6)]],
    contactPhone: ['', Validators.required],
    adminPhone: [''],
    taxNumber: [''],
    commercialRegister: [''],
    baseWebsiteUrl: [''],
    integrationType: [0, [Validators.required, Validators.min(0)]],
    isActive: [true],
  });

  // ---------- Restore-by-ID modal ----------
  readonly restoreModalOpen = signal(false);
  readonly restoringById = signal(false);
  readonly restoreForm = this._fb.nonNullable.group({
    id: ['', [Validators.required, Validators.pattern(/^[1-9]\d*$/)]],
  });

  readonly hasFilters = computed(() => !!this.search().trim() || this.activeFilter() !== null);

  readonly deleteMessage = computed(
    () =>
      `هل أنت متأكد من حذف شركة "${this.companyDisplayName(this.pendingDelete())}"؟ يمكنك استعادتها لاحقاً.`,
  );

  readonly reviewMessage = computed(() => {
    const r = this.pendingReview();
    const name = r?.nameAr?.trim() || r?.nameEn?.trim() || `#${r?.id ?? ''}`;
    return `هل تريد اعتماد وتفعيل طلب شركة التوصيل "${name}"؟`;
  });

  readonly pageItems = computed<number[]>(() => {
    const total = this.totalPages();
    const current = this.page();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

    const pages = new Set([1, total, current, current - 1, current + 1]);
    const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
    const result: number[] = [];
    sorted.forEach((p, i) => {
      if (i > 0 && p - sorted[i - 1] > 1) result.push(0);
      result.push(p);
    });
    return result;
  });

  readonly rangeLabel = computed(() => {
    const count = this.itemsCount();
    if (count === 0) return '';
    const from = (this.page() - 1) * PAGE_SIZE + 1;
    const to = Math.min(this.page() * PAGE_SIZE, count);
    return `${from}–${to} من ${count}`;
  });

  private readonly _searchChanges = new Subject<void>();
  private _companiesRequest?: Subscription;
  private _requestsRequest?: Subscription;

  constructor() {
    this._searchChanges
      .pipe(debounceTime(400), takeUntilDestroyed())
      .subscribe(() => this.goToPage(1));

    inject(DestroyRef).onDestroy(() => {
      this._companiesRequest?.unsubscribe();
      this._requestsRequest?.unsubscribe();
    });

    this.loadCompanies();
    this.loadRequests();
  }

  setTab(tab: 'companies' | 'requests'): void {
    this.activeTab.set(tab);
  }

  // ---------- Companies loading & filters ----------
  onSearch(value: string): void {
    this.search.set(value);
    this._searchChanges.next();
  }

  setActiveFilter(value: boolean | null): void {
    if (this.activeFilter() === value) return;
    this.activeFilter.set(value);
    this.goToPage(1);
  }

  clearFilters(): void {
    this.search.set('');
    this.activeFilter.set(null);
    this.goToPage(1);
  }

  goToPage(page: number): void {
    this.page.set(Math.min(Math.max(page, 1), Math.max(this.totalPages(), 1)));
    this.loadCompanies();
  }

  loadCompanies(): void {
    this._companiesRequest?.unsubscribe();
    this.isLoading.set(true);
    this.error.set(null);

    this._companiesRequest = this._service
      .getAll({
        pageNumber: this.page(),
        pageSize: PAGE_SIZE,
        searchValue: this.search(),
        sortField: 'id',
        sortDirection: 'desc',
        isActive: this.activeFilter(),
      })
      .subscribe({
        next: (res) => {
          this.brokenLogos.set(new Set());
          this.companies.set(res.items);
          this.itemsCount.set(res.itemsCount);
          this.totalPages.set(res.totalPages);
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load delivery companies:', err);
          this.isLoading.set(false);
          this.error.set('تعذر تحميل شركات التوصيل');
        },
      });
  }

  loadRequests(): void {
    this._requestsRequest?.unsubscribe();
    this.isLoadingRequests.set(true);
    this.requestsError.set(null);

    this._requestsRequest = this._service.getRequests().subscribe({
      next: (list) => {
        this.requests.set(list);
        this.isLoadingRequests.set(false);
      },
      error: (err) => {
        console.error('Failed to load delivery requests:', err);
        this.isLoadingRequests.set(false);
        this.requestsError.set('تعذر تحميل طلبات التسجيل');
      },
    });
  }

  companyDisplayName(company: AdminDeliveryCompany | null): string {
    if (!company) return '';
    return clean(company.nameAr) || clean(company.nameEn) || `شركة #${company.id}`;
  }

  logoUrl(company: AdminDeliveryCompany): string {
    if (this.brokenLogos().has(company.id) || !company.logoUrl) return '';
    return resolveAdminFileUrl(company.logoUrl);
  }

  onLogoError(id: number): void {
    this.brokenLogos.update((set) => new Set(set).add(id));
  }

  cleanValue(value: string | null | undefined): string | null {
    return clean(value);
  }

  websiteHref(url: string | null | undefined): string {
    const v = clean(url);
    if (!v) return '';
    return v.startsWith('http://') || v.startsWith('https://') ? v : `https://${v}`;
  }

  openCompanyDetails(company: AdminDeliveryCompany): void {
    this._router.navigate(['/admin/delivery-companies', company.id], {
      state: { company },
    });
  }

  // ---------- Toggle Active ----------
  toggleActive(company: AdminDeliveryCompany): void {
    if (this.togglingId() !== null) return;
    this.togglingId.set(company.id);

    this._service.toggleActive(company.id).subscribe({
      next: () => {
        this.togglingId.set(null);
        this.companies.update((list) =>
          list.map((c) => (c.id === company.id ? { ...c, isActive: !c.isActive } : c)),
        );
        this._toast.success(company.isActive ? 'تم تعطيل الشركة بنجاح' : 'تم تفعيل الشركة بنجاح');
      },
      error: (err) => {
        console.error('Failed to toggle delivery company:', err);
        this.togglingId.set(null);
        this._toast.error(apiErrorMessage(err, 'تعذر تغيير حالة الشركة'));
      },
    });
  }

  // ---------- Delete ----------
  askDelete(company: AdminDeliveryCompany): void {
    if (this.deletingId() !== null) return;
    this.pendingDelete.set(company);
  }

  confirmDelete(): void {
    const company = this.pendingDelete();
    if (!company || this.deletingId() !== null) return;

    this.deletingId.set(company.id);
    this._service.delete(company.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.pendingDelete.set(null);
        this._toast.success('تم حذف شركة التوصيل');
        const lastOnPage = this.companies().length === 1 && this.page() > 1;
        this.goToPage(lastOnPage ? this.page() - 1 : this.page());
      },
      error: (err) => {
        console.error('Failed to delete delivery company:', err);
        this.deletingId.set(null);
        this.pendingDelete.set(null);
        this._toast.error(apiErrorMessage(err, 'تعذر حذف شركة التوصيل'));
      },
    });
  }

  // ---------- Restore ----------
  restoreCompany(id: number): void {
    if (this.restoringId() !== null) return;
    this.restoringId.set(id);

    this._service.restore(id).subscribe({
      next: () => {
        this.restoringId.set(null);
        this._toast.success('تمت استعادة شركة التوصيل');
        this.loadCompanies();
      },
      error: (err) => {
        console.error('Failed to restore delivery company:', err);
        this.restoringId.set(null);
        this._toast.error(apiErrorMessage(err, 'تعذر استعادة شركة التوصيل'));
      },
    });
  }

  openRestoreModal(): void {
    this.restoreForm.reset({ id: '' });
    this.restoreModalOpen.set(true);
  }

  closeRestoreModal(): void {
    if (this.restoringById()) return;
    this.restoreModalOpen.set(false);
  }

  submitRestoreById(): void {
    if (this.restoringById()) return;
    if (this.restoreForm.invalid) {
      this.restoreForm.markAllAsTouched();
      this._toast.warning('أدخل رقم شركة صحيح');
      return;
    }

    const id = Number(this.restoreForm.getRawValue().id);
    this.restoringById.set(true);
    this._service.restore(id).subscribe({
      next: () => {
        this.restoringById.set(false);
        this.restoreModalOpen.set(false);
        this._toast.success(`تمت استعادة الشركة #${id} بنجاح`);
        this.loadCompanies();
      },
      error: (err) => {
        console.error('Failed to restore delivery company by id:', err);
        this.restoringById.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر استعادة الشركة'));
      },
    });
  }

  // ---------- Review Request ----------
  askReview(request: AdminDeliveryRequest): void {
    if (this.reviewingId() !== null) return;
    this.pendingReview.set(request);
  }

  confirmReview(): void {
    const req = this.pendingReview();
    if (!req || this.reviewingId() !== null) return;

    this.reviewingId.set(req.id);
    this._service.reviewRequest(req.id).subscribe({
      next: () => {
        this.reviewingId.set(null);
        this.pendingReview.set(null);
        this.requests.update((list) => list.filter((r) => r.id !== req.id));
        this._toast.success('تم اعتماد طلب شركة التوصيل بنجاح');
        this.loadCompanies();
      },
      error: (err) => {
        console.error('Failed to review delivery request:', err);
        this.reviewingId.set(null);
        this.pendingReview.set(null);
        this._toast.error(apiErrorMessage(err, 'تعذر اعتماد الطلب'));
      },
    });
  }

  // ---------- Add / Edit modal ----------
  openAddModal(): void {
    this.editingCompany.set(null);
    this.form.controls.password.setValidators([Validators.required, Validators.minLength(6)]);
    this.form.controls.password.updateValueAndValidity({ emitEvent: false });
    this.form.reset({
      nameAr: '',
      nameEn: '',
      userName: '',
      email: '',
      password: '',
      contactPhone: '',
      adminPhone: '',
      taxNumber: '',
      commercialRegister: '',
      baseWebsiteUrl: '',
      integrationType: 0,
      isActive: true,
    });
    this.logoPreview.set('');
    this.logoDataUrl.set('');
    this.formOpen.set(true);
  }

  openEditModal(company: AdminDeliveryCompany): void {
    this.editingCompany.set(company);
    this.form.controls.password.setValidators([Validators.minLength(6)]);
    this.form.controls.password.updateValueAndValidity({ emitEvent: false });
    this.form.reset({
      nameAr: clean(company.nameAr) ?? '',
      nameEn: clean(company.nameEn) ?? '',
      userName: clean(company.userName) ?? '',
      email: clean(company.email) ?? '',
      password: '',
      contactPhone: clean(company.contactPhone) ?? '',
      adminPhone: clean(company.adminPhone) ?? '',
      taxNumber: clean(company.taxNumber) ?? '',
      commercialRegister: clean(company.commercialRegister) ?? '',
      baseWebsiteUrl: clean(company.baseWebsiteUrl) ?? '',
      integrationType: Number(company.integrationType ?? 0),
      isActive: !!company.isActive,
    });
    this.logoPreview.set(company.logoUrl ? resolveAdminFileUrl(company.logoUrl) : '');
    this.logoDataUrl.set('');
    this.formOpen.set(true);
  }

  closeFormModal(): void {
    if (this.saving()) return;
    this.formOpen.set(false);
  }

  async onLogoSelected(file: File): Promise<void> {
    if (!file.type.startsWith('image/')) {
      this._toast.warning('اختر ملف صورة للشعار');
      return;
    }
    if (file.size > MAX_LOGO_MB * 1024 * 1024) {
      this._toast.warning(`حجم الشعار يجب ألا يزيد عن ${MAX_LOGO_MB} ميجابايت`);
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      this.logoDataUrl.set(dataUrl);
      this.logoPreview.set(dataUrl);
    } catch {
      this._toast.error('تعذر قراءة الصورة');
    }
  }

  removeLogo(): void {
    this.logoDataUrl.set('');
    this.logoPreview.set('');
  }

  saveCompany(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this._toast.warning('يرجى إكمال الحقول المطلوبة بشكل صحيح');
      return;
    }

    const v = this.form.getRawValue();
    const editing = this.editingCompany();
    const newLogo = this.logoDataUrl();
    const logoPayload = newLogo
      ? {
          base64String: newLogo,
          photoTitle: v.nameAr.trim(),
          photoDiscription: v.nameEn.trim(),
        }
      : undefined;

    const common = {
      nameAr: v.nameAr.trim(),
      nameEn: v.nameEn.trim(),
      userName: v.userName.trim(),
      email: v.email.trim(),
      contactPhone: v.contactPhone.trim(),
      adminPhone: v.adminPhone.trim() || null,
      taxNumber: v.taxNumber.trim() || null,
      commercialRegister: v.commercialRegister.trim() || null,
      baseWebsiteUrl: v.baseWebsiteUrl.trim() || null,
      isActive: !!v.isActive,
      integrationType: Number(v.integrationType ?? 0),
      ...(logoPayload ? { logo: logoPayload } : {}),
    };

    this.saving.set(true);

    const req$ = editing
      ? this._service.update(editing.id, {
          ...common,
          newPassword: v.password.trim() || null,
        })
      : this._service.add({
          ...common,
          password: v.password,
        });

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this._toast.success(
          editing ? 'تم تحديث بيانات الشركة بنجاح' : 'تمت إضافة شركة التوصيل بنجاح',
        );
        this.loadCompanies();
      },
      error: (err) => {
        console.error('Failed to save delivery company:', err);
        this.saving.set(false);
        this._toast.error(
          apiErrorMessage(err, editing ? 'تعذر تحديث بيانات الشركة' : 'تعذر إضافة شركة التوصيل'),
        );
      },
    });
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    if (this.formOpen() && !this.saving()) this.closeFormModal();
    else if (this.restoreModalOpen() && !this.restoringById()) this.closeRestoreModal();
  }
}

function clean(value: string | null | undefined): string | null {
  const v = value?.trim();
  return v && v !== 'string' ? v : null;
}
