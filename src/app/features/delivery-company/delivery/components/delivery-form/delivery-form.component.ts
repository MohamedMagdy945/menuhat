import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastService } from '../../../../../core/services/toast.service';
import { FormInputComponent } from '../../../../../shared/components/form-input/form-input.component';
import { AdminRestaurantMediaFieldComponent } from '../../../../admin-panel/restaurants/components/restaurant-media-field/restaurant-media-field.component';
import { resolveAdminFileUrl } from '../../../../admin-panel/utils/admin-file-url';
import { DRIVER_DOCUMENTS, apiErrorMessage } from '../../delivery-driver.utils';
import { DeliveryDriversService } from '../../delivery-drivers.service';
import { DeliveryDriver } from '../../models/delivery-driver.model';
import { DeliveryDriverDocumentKey } from '../../models/delivery-driver-document-key.model';

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

type DocumentValues = Record<DeliveryDriverDocumentKey, string | null>;

const EMPTY_DOCUMENTS = (): DocumentValues => ({
  nationalIdURL: null,
  drivingLicenseURL: null,
  vehicleLicenseURL: null,
  criminalRecordURL: null,
  responsibilityFormURL: null,
  guaranteeFormURL: null,
});

/**
 * Add (`/delivery-company/delivery/new`, POST /DeliveryCompany/drivers) or edit
 * (`/delivery-company/delivery/:id/edit`, PUT /DeliveryCompany/drivers/{id}) a driver.
 * Document photos: new ones are sent as data URLs, untouched ones keep their backend path.
 */
@Component({
  selector: 'app-delivery-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FormInputComponent,
    AdminRestaurantMediaFieldComponent,
  ],
  templateUrl: './delivery-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryFormComponent {
  private readonly _drivers = inject(DeliveryDriversService);
  private readonly _router = inject(Router);
  private readonly _toast = inject(ToastService);

  private readonly _idParam = inject(ActivatedRoute).snapshot.paramMap.get('id');
  readonly id = this._idParam ? Number(this._idParam) : null;
  readonly isEdit = this.id !== null;

  readonly isLoading = signal(this.isEdit);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly isActive = signal(true);

  /** Value sent for each document: backend path (unchanged), data URL (new) or null. */
  readonly docs = signal<DocumentValues>(EMPTY_DOCUMENTS());
  readonly documentFields = computed(() => {
    const values = this.docs();
    return DRIVER_DOCUMENTS.map((doc) => {
      const v = values[doc.key];
      return { ...doc, url: v?.startsWith('data:') ? v : resolveAdminFileUrl(v) };
    });
  });

  readonly form = inject(FormBuilder).nonNullable.group({
    nameAr: ['', [Validators.required, Validators.maxLength(150)]],
    nameEn: ['', Validators.maxLength(150)],
    phone: ['', [Validators.required, Validators.maxLength(20), Validators.pattern(/^\+?\d+$/)]],
    username: ['', [Validators.required, Validators.maxLength(100)]],
    /** Create: required. Edit: optional new password. */
    password: [
      '',
      this.isEdit ? [Validators.minLength(6)] : [Validators.required, Validators.minLength(6)],
    ],
    nationalId: ['', [Validators.maxLength(20), Validators.pattern(/^\d*$/)]],
    drivingLicenseNumber: ['', Validators.maxLength(50)],
    vehicleNumber: ['', Validators.maxLength(30)],
    guaranteeFormLocation: ['', Validators.maxLength(250)],
  });

  readonly validationMessages = {
    nameAr: { required: 'الاسم بالعربية مطلوب', maxlength: 'الحد الأقصى 150 حرف' },
    nameEn: { maxlength: 'الحد الأقصى 150 حرف' },
    phone: {
      required: 'رقم الهاتف مطلوب',
      pattern: 'رقم الهاتف يجب أن يحتوي على أرقام فقط',
      maxlength: 'الحد الأقصى 20 رقم',
    },
    username: { required: 'اسم المستخدم مطلوب', maxlength: 'الحد الأقصى 100 حرف' },
    password: {
      required: 'كلمة المرور مطلوبة',
      minlength: 'كلمة المرور 6 أحرف على الأقل',
    },
    nationalId: { pattern: 'الرقم القومي أرقام فقط', maxlength: 'الحد الأقصى 20 رقم' },
    drivingLicenseNumber: { maxlength: 'الحد الأقصى 50 حرف' },
    vehicleNumber: { maxlength: 'الحد الأقصى 30 حرف' },
    guaranteeFormLocation: { maxlength: 'الحد الأقصى 250 حرف' },
  };

  constructor() {
    if (this.isEdit) {
      if (!Number.isFinite(this.id) || (this.id ?? 0) <= 0) {
        this._router.navigate(['/delivery-company/delivery']);
        return;
      }
      this._load();
    }
  }

  private _load(): void {
    this._drivers.getDriver(this.id!).subscribe({
      next: (d) => {
        this.isLoading.set(false);
        if (!d) {
          this._toast.error('لم يتم العثور على المندوب');
          this._router.navigate(['/delivery-company/delivery']);
          return;
        }
        this._fill(d);
      },
      error: (err) => {
        this.isLoading.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر تحميل بيانات المندوب'));
        this._router.navigate(['/delivery-company/delivery']);
      },
    });
  }

  private _fill(d: DeliveryDriver): void {
    this.form.patchValue({
      nameAr: d.nameAr ?? '',
      nameEn: d.nameEn ?? '',
      phone: d.phone ?? '',
      username: d.username ?? '',
      password: '',
      nationalId: d.nationalId ?? '',
      drivingLicenseNumber: d.drivingLicenseNumber ?? '',
      vehicleNumber: d.vehicleNumber ?? '',
      guaranteeFormLocation: d.guaranteeFormLocation ?? '',
    });
    this.isActive.set(d.isActive !== false);
    const docs = EMPTY_DOCUMENTS();
    for (const doc of DRIVER_DOCUMENTS) docs[doc.key] = d[doc.key] || null;
    this.docs.set(docs);
  }

  onDocumentSelected(key: DeliveryDriverDocumentKey, file: File): void {
    if (!file.type.startsWith('image/')) {
      this._toast.warning('يرجى اختيار ملف صورة صالح');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      this._toast.warning('حجم الصورة يجب ألا يتجاوز 3 ميجابايت');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => this.docs.update((d) => ({ ...d, [key]: reader.result as string }));
    reader.readAsDataURL(file);
  }

  onDocumentRemoved(key: DeliveryDriverDocumentKey): void {
    this.docs.update((d) => ({ ...d, [key]: null }));
  }

  onSubmit(): void {
    if (this.isSaving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this._toast.warning('يرجى مراجعة الحقول المطلوبة');
      return;
    }

    const v = this.form.getRawValue();
    const optional = (s: string) => s.trim() || null;
    const common = {
      nameAr: v.nameAr.trim(),
      nameEn: optional(v.nameEn),
      phone: v.phone.trim(),
      username: v.username.trim(),
      nationalId: optional(v.nationalId),
      drivingLicenseNumber: optional(v.drivingLicenseNumber),
      vehicleNumber: optional(v.vehicleNumber),
      guaranteeFormLocation: optional(v.guaranteeFormLocation),
      ...this.docs(),
      isActive: this.isActive(),
    };

    const request$ = this.isEdit
      ? this._drivers.update(this.id!, { ...common, newPassword: v.password || null })
      : this._drivers.create({ ...common, password: v.password });

    this.isSaving.set(true);
    this.errorMessage.set('');
    request$.subscribe({
      next: () => {
        this.isSaving.set(false);
        this._toast.success(this.isEdit ? 'تم حفظ بيانات المندوب' : 'تمت إضافة المندوب');
        this._router.navigate(
          this.isEdit ? ['/delivery-company/delivery', this.id] : ['/delivery-company/delivery'],
        );
      },
      error: (err) => {
        this.isSaving.set(false);
        this.errorMessage.set(
          apiErrorMessage(err, this.isEdit ? 'تعذر حفظ التعديلات' : 'تعذر إضافة المندوب'),
        );
      },
    });
  }
}
