import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, switchMap } from 'rxjs';

import { CommonDateService } from '../../../../core/common-data/common-date';
import { environment } from '../../../../core/environments/environment';
import { FILES_ORIGIN } from '../../../../core/constants/files.constants';
import { DropdownItem } from '../../../../core/models/dropdown-item.model';
import { ToastService } from '../../../../core/services/toast.service';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { FormSelectComponent } from '../../../../shared/components/form-select/form-select.component';
import { LoadingButtonComponent } from '../../../../shared/components/loading-button/loading-button.component';
import { FormSelectOption } from '../../../../shared/models/form-select-option.model';
import { DashboardService } from '../../dashboard/dashboard.service';
import { RestaurantDeliveryService } from '../../orders/services/restaurant-delivery.service';
import {
  RestaurantDeliveryFieldsComponent,
  restaurantDeliveryValid,
} from '../components/restaurant-delivery-fields/restaurant-delivery-fields.component';
import { OwnerRestaurant } from '../models/owner-restaurant.model';
import { OwnerRestaurantUpdateRequest } from '../models/owner-restaurant-update-request.model';
import { RestaurantFileKind } from '../models/restaurant-file-kind.model';
import { RestaurantFileState } from '../models/restaurant-file-state.model';
import { OwnerRestaurantService } from '../services/owner-restaurant.service';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const COORDINATE_PATTERN = /^-?\d+(\.\d+)?$/;

/**
 * Owner's restaurant edit page — `/dashboard/menu/edit` (opened from "تعديل البيانات الأساسية").
 * GET /ClientsMenus/{id} fills the form; PUT /ClientsMenus/{id} saves it (files only when
 * replaced). The restaurant id comes from GET /Dashboard.
 */
@Component({
  selector: 'app-edit-restaurant',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FormInputComponent,
    FormSelectComponent,
    LoadingButtonComponent,
    RestaurantDeliveryFieldsComponent,
  ],
  templateUrl: './edit-restaurant.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditRestaurantComponent implements OnInit {
  private readonly _fb = inject(FormBuilder);
  private readonly _router = inject(Router);
  private readonly _toast = inject(ToastService);
  private readonly _commonData = inject(CommonDateService);
  private readonly _dashboard = inject(DashboardService);
  private readonly _restaurants = inject(OwnerRestaurantService);
  private readonly _delivery = inject(RestaurantDeliveryService);

  readonly backLink = '/dashboard/menu/details';

  readonly form = this._fb.nonNullable.group({
    clientName: ['', [Validators.required, Validators.minLength(2)]],
    clientName_En: [''],
    governmentId: [null as number | null, Validators.required],
    cityId: [null as number | null, Validators.required],
    address: ['', Validators.required],
    address_En: [''],
    fieldId: [null as number | null, Validators.required],
    orderConditionId: [null as number | null, Validators.required],
    latitude: ['', Validators.pattern(COORDINATE_PATTERN)],
    longitude: ['', Validators.pattern(COORDINATE_PATTERN)],
    fromTime: ['10:00', Validators.required],
    toTime: ['22:00', Validators.required],
    notes: [''],
    isVisable: [true],
  });

  readonly isLoading = signal(true);
  readonly loadFailed = signal(false);
  readonly isSaving = signal(false);
  readonly submitted = signal(false);

  private _restaurantId = 0;
  readonly serial = signal('');

  // Lookups
  readonly governmentOptions = signal<FormSelectOption[]>([]);
  readonly cityOptions = signal<FormSelectOption[]>([]);
  readonly fieldOptions = signal<FormSelectOption[]>([]);
  readonly orderConditionOptions = signal<FormSelectOption[]>([]);
  readonly isLoadingCities = signal(false);

  // Delivery (edited by app-restaurant-delivery-fields)
  readonly deliveryMethodId = signal(1);
  readonly selectedCompanyIds = signal<number[]>([]);

  // Files
  readonly files = signal<Record<RestaurantFileKind, RestaurantFileState>>({
    logo: { current: '', picked: '' },
    cover: { current: '', picked: '' },
    pdf: { current: '', picked: '' },
  });
  readonly fileCards: { kind: RestaurantFileKind; title: string; hint: string; icon: string }[] = [
    { kind: 'logo', title: 'شعار المطعم', hint: 'صورة الشعار (Logo)', icon: 'restaurant' },
    { kind: 'cover', title: 'صورة الغلاف', hint: 'بانر المتجر (Cover)', icon: 'panorama' },
    { kind: 'pdf', title: 'قائمة الطعام', hint: 'صورة المنيو (Menu)', icon: 'restaurant_menu' },
  ];

  readonly errors = {
    clientName: { required: 'اسم المطعم بالعربية مطلوب', minlength: 'الاسم قصير جدًا' },
    governmentId: { required: 'يرجى اختيار المحافظة' },
    cityId: { required: 'يرجى اختيار المدينة' },
    address: { required: 'العنوان بالتفصيل مطلوب' },
    fieldId: { required: 'يرجى اختيار نشاط المطعم' },
    orderConditionId: { required: 'يرجى اختيار شروط الطلب' },
    coordinate: { pattern: 'أدخل رقمًا صحيحًا مثل 30.0444' },
    time: { required: 'الوقت مطلوب' },
  };

  ngOnInit(): void {
    this.loadLookup(this._commonData.getGovernments(), this.governmentOptions);
    this.loadLookup(this._commonData.getFields(), this.fieldOptions);
    this.loadLookup(this._commonData.getOrderConditions(), this.orderConditionOptions);
    this.loadRestaurant();
  }

  // ---------- Load ----------
  loadRestaurant(): void {
    this.isLoading.set(true);
    this.loadFailed.set(false);
    this._dashboard
      .resolveRestaurantId()
      .pipe(
        switchMap((id): Observable<OwnerRestaurant | null> => {
          if (!id) return of(null);
          this._restaurantId = id;
          return this._restaurants.getRestaurant(id);
        }),
      )
      .subscribe({
        next: (restaurant) => {
          this.isLoading.set(false);
          if (!restaurant) {
            this.loadFailed.set(true);
            return;
          }
          this.applyRestaurant(restaurant);
        },
        error: (err) => {
          console.error('Failed to load restaurant:', err);
          this.isLoading.set(false);
          this.loadFailed.set(true);
        },
      });
  }

  private applyRestaurant(r: OwnerRestaurant): void {
    this.serial.set(r.serial ?? '');
    this.form.reset({
      clientName: r.clientName ?? '',
      clientName_En: r.clientName_En ?? '',
      governmentId: r.governmentId || null,
      cityId: r.cityId || null,
      address: r.address ?? '',
      address_En: r.address_En ?? '',
      fieldId: r.fieldId || null,
      orderConditionId: r.orderConditionId || null,
      latitude: r.latitude != null ? String(r.latitude) : '',
      longitude: r.longitude != null ? String(r.longitude) : '',
      fromTime: r.fromTime ? r.fromTime.slice(0, 5) : '10:00',
      toTime: r.toTime ? r.toTime.slice(0, 5) : '22:00',
      notes: r.notes ?? '',
      isVisable: r.isVisable !== false,
    });
    this.loadCities(r.governmentId);

    this.deliveryMethodId.set([1, 2, 3].includes(r.delivryMethod) ? r.delivryMethod : 1);
    this.selectedCompanyIds.set(
      (r.deliveryCompanies ?? []).map((c) => Number(c.deliveryCompanyId)).filter(Boolean),
    );

    this.files.set({
      logo: { current: this.resolveFileUrl(r.logoURL), picked: '' },
      cover: { current: this.resolveFileUrl(r.coverURL), picked: '' },
      pdf: { current: this.resolveFileUrl(r.pdfURL), picked: '' },
    });
  }

  // ---------- Location ----------
  onGovernmentChange(id: number | null): void {
    this.form.controls.cityId.setValue(null);
    this.loadCities(id);
  }

  private loadCities(governmentId: number | null): void {
    this.cityOptions.set([]);
    if (!governmentId) return;
    this.isLoadingCities.set(true);
    this._commonData.getCitiesByGovernmentId(Number(governmentId)).subscribe({
      next: (list) => {
        this.cityOptions.set(this.toOptions(list));
        this.isLoadingCities.set(false);
      },
      error: () => this.isLoadingCities.set(false),
    });
  }

  // ---------- Files ----------
  preview(kind: RestaurantFileKind): string {
    const file = this.files()[kind];
    return file.picked || file.current;
  }

  onFileSelected(kind: RestaurantFileKind, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this._toast.warning('يرجى اختيار ملف صورة صالح');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      this._toast.warning('حجم الملف يجب ألا يزيد عن 5 ميجابايت');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      this.files.update((all) => ({ ...all, [kind]: { ...all[kind], picked: dataUrl } }));
    };
    reader.onerror = () => this._toast.error('تعذر قراءة الملف');
    reader.readAsDataURL(file);
  }

  /** Drops a newly picked file (the saved one stays). */
  undoFile(kind: RestaurantFileKind): void {
    this.files.update((all) => ({ ...all, [kind]: { ...all[kind], picked: '' } }));
  }

  // ---------- Save ----------
  save(): void {
    if (this.isSaving() || this.isLoading()) return;
    this.submitted.set(true);
    if (
      this.form.invalid ||
      !restaurantDeliveryValid(this.deliveryMethodId(), this.selectedCompanyIds())
    ) {
      this.form.markAllAsTouched();
      this._toast.warning('يرجى ملء جميع الحقول المطلوبة بشكل صحيح');
      return;
    }

    this.isSaving.set(true);
    this._restaurants.updateRestaurant(this._restaurantId, this.buildBody()).subscribe({
      next: () => {
        this.isSaving.set(false);
        this._toast.success('تم تحديث بيانات المطعم');
        this._dashboard.loadDashboard();
        this._delivery.reset();
        this._router.navigate([this.backLink]);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Failed to update restaurant:', err);
        this.isSaving.set(false);
        const message = err?.error?.message;
        this._toast.error(
          typeof message === 'string' && message ? message : 'تعذر تحديث بيانات المطعم',
        );
      },
    });
  }

  private buildBody(): OwnerRestaurantUpdateRequest {
    const v = this.form.getRawValue();
    const files = this.files();
    const file = (kind: RestaurantFileKind) =>
      files[kind].picked ? { base64String: files[kind].picked } : null;
    const coordinate = (value: string) => (value.trim() ? Number(value) : null);

    return {
      clientName: v.clientName.trim(),
      clientName_En: v.clientName_En.trim() || null,
      governmentId: Number(v.governmentId),
      cityId: Number(v.cityId),
      address: v.address.trim() || null,
      address_En: v.address_En.trim() || null,
      fieldId: Number(v.fieldId),
      orderConditionId: Number(v.orderConditionId),
      latitude: coordinate(v.latitude),
      longitude: coordinate(v.longitude),
      pdfURL: file('pdf'),
      logoURL: file('logo'),
      coverURL: file('cover'),
      fromTime: this.toTimeSpan(v.fromTime),
      toTime: this.toTimeSpan(v.toTime),
      // The backend rejects `notes: null` with a 400 («البيانات المدخلة غير صحيحة»); "" is accepted.
      notes: v.notes.trim(),
      isVisable: v.isVisable,
      deliverymthod: this.deliveryMethodId(),
      deliveryCompanyIds: this.deliveryMethodId() === 1 ? [] : this.selectedCompanyIds(),
    };
  }

  // ---------- Helpers ----------
  private loadLookup(
    source: Observable<DropdownItem[]>,
    target: { set(value: FormSelectOption[]): void },
  ): void {
    source.subscribe({
      next: (list) => target.set(this.toOptions(list)),
      error: (err) => console.error('Failed to load lookup:', err),
    });
  }

  private toOptions(list: DropdownItem[] | null): FormSelectOption[] {
    return (list ?? []).map((item) => ({ value: item.id, label: item.name }));
  }

  /** "10:00" → "10:00:00" (TimeSpan). */
  private toTimeSpan(value: string): string {
    return value.length === 5 ? `${value}:00` : value;
  }

  private resolveFileUrl(path: string | null | undefined): string {
    if (!path) return '';
    if (/^https?:\/\//.test(path)) return path;
    if (/^\/(UploadedFiles|DefaultImages)\//i.test(path)) return `${FILES_ORIGIN}${path}`;
    return `${environment.filesUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }
}
