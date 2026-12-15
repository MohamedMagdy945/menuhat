import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastService } from '../../../core/services/toast.service';
import { UserDataService } from '../../../core/services/userData.service';
import { FormInputComponent } from '../../../shared/components/form-input/form-input.component';
import { LoadingButtonComponent } from '../../../shared/components/loading-button/loading-button.component';
import { resolveAdminFileUrl } from '../../admin-panel/utils/admin-file-url';
import { apiErrorMessage, driverInitials } from '../delivery/delivery-driver.utils';
import { DeliveryCompanyProfileService } from './delivery-company-profile.service';
import { DeliveryCompanyProfile } from './models/delivery-company-profile.model';
import { UpdateDeliveryCompanyProfileRequest } from './models/update-delivery-company-profile-request.model';

const MAX_LOGO_BYTES = 3 * 1024 * 1024;

/**
 * `/delivery-company/profile` — the signed-in company's data (GET /DeliveryCompany/profile);
 * "تعديل البيانات" switches to a form saved with PUT /DeliveryCompany/profile.
 */
@Component({
  selector: 'app-delivery-company-profile',
  imports: [ReactiveFormsModule, FormInputComponent, LoadingButtonComponent],
  templateUrl: './delivery-company-profile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryCompanyProfileComponent {
  private readonly _profile = inject(DeliveryCompanyProfileService);
  private readonly _toast = inject(ToastService);
  private readonly _userData = inject(UserDataService);

  readonly editing = signal(false);
  readonly isSaving = signal(false);
  /** Data URL of a newly picked logo (sent as `logoBase64`). */
  readonly newLogo = signal<string | null>(null);

  readonly form = inject(FormBuilder).nonNullable.group({
    nameAr: ['', [Validators.required, Validators.maxLength(100)]],
    nameEn: ['', Validators.maxLength(100)],
    userName: ['', Validators.maxLength(100)],
    email: ['', [Validators.email, Validators.maxLength(150)]],
    contactPhone: ['', [Validators.maxLength(25), Validators.pattern(/^[+0-9\s-]{7,25}$/)]],
    adminPhone: ['', [Validators.maxLength(25), Validators.pattern(/^[+0-9\s-]{7,25}$/)]],
    taxNumber: ['', Validators.maxLength(50)],
    commercialRegister: ['', Validators.maxLength(50)],
    baseWebsiteUrl: ['', Validators.maxLength(100)],
  });

  readonly errors = {
    nameAr: { required: 'اسم الشركة بالعربية مطلوب', maxlength: 'الحد الأقصى 100 حرف' },
    nameEn: { maxlength: 'الحد الأقصى 100 حرف' },
    userName: { maxlength: 'الحد الأقصى 100 حرف' },
    email: { email: 'يرجى إدخال بريد إلكتروني صحيح', maxlength: 'الحد الأقصى 150 حرف' },
    phone: { pattern: 'يرجى إدخال رقم هاتف صحيح', maxlength: 'الحد الأقصى 25 رقم' },
    short: { maxlength: 'الحد الأقصى 50 حرف' },
    url: { maxlength: 'الحد الأقصى 100 حرف' },
  };

  readonly profile = signal<DeliveryCompanyProfile | null>(null);
  readonly isLoading = signal(true);
  readonly hasError = signal(false);
  readonly logoFailed = signal(false);

  readonly name = computed(() => {
    const p = this.profile();
    return p?.nameAr?.trim() || p?.nameEn?.trim() || 'شركة التوصيل';
  });
  readonly initials = computed(() => driverInitials(this.name()));
  readonly logoUrl = computed(() => resolveAdminFileUrl(this.profile()?.logoUrl));

  readonly info = computed(() => {
    const p = this.profile();
    if (!p) return [];
    return [
      { icon: 'translate', label: 'الاسم بالعربية', value: p.nameAr },
      { icon: 'translate', label: 'الاسم بالإنجليزية', value: p.nameEn, ltr: true },
      { icon: 'alternate_email', label: 'اسم المستخدم', value: p.userName, ltr: true },
      { icon: 'mail', label: 'البريد الإلكتروني', value: p.email, ltr: true, mail: true },
      { icon: 'call', label: 'رقم التواصل', value: p.contactPhone, ltr: true, tel: true },
      {
        icon: 'language',
        label: 'الموقع الإلكتروني',
        value: p.baseWebsiteUrl,
        ltr: true,
        link: true,
      },
    ];
  });

  readonly legal = computed(() => {
    const p = this.profile();
    if (!p) return [];
    return [
      { icon: 'receipt', label: 'الرقم الضريبي', value: p.taxNumber },
      { icon: 'description', label: 'السجل التجاري', value: p.commercialRegister },
    ];
  });

  constructor() {
    this.load();
  }

  startEdit(): void {
    const p = this.profile();
    if (!p) return;
    this.form.reset({
      nameAr: p.nameAr ?? '',
      nameEn: p.nameEn ?? '',
      userName: p.userName ?? '',
      email: p.email ?? '',
      contactPhone: p.contactPhone ?? '',
      adminPhone: '',
      taxNumber: p.taxNumber ?? '',
      commercialRegister: p.commercialRegister ?? '',
      baseWebsiteUrl: p.baseWebsiteUrl ?? '',
    });
    this.newLogo.set(null);
    this.editing.set(true);
  }

  cancelEdit(): void {
    if (this.isSaving()) return;
    this.editing.set(false);
    this.newLogo.set(null);
  }

  onLogoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this._toast.error('اختر ملف صورة');
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      this._toast.error('حجم الصورة يجب ألا يزيد عن 3 ميجابايت');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => this.newLogo.set(String(reader.result ?? '') || null);
    reader.onerror = () => this._toast.error('تعذر قراءة الصورة');
    reader.readAsDataURL(file);
  }

  save(): void {
    if (this.isSaving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this._toast.warning('يرجى مراجعة البيانات المدخلة');
      return;
    }
    const v = this.form.getRawValue();
    const text = (value: string) => value.trim() || null;
    const body: UpdateDeliveryCompanyProfileRequest = {
      nameAr: text(v.nameAr),
      nameEn: text(v.nameEn),
      userName: text(v.userName),
      email: text(v.email),
      contactPhone: text(v.contactPhone),
      taxNumber: text(v.taxNumber),
      commercialRegister: text(v.commercialRegister),
      baseWebsiteUrl: text(v.baseWebsiteUrl),
    };
    // Not returned by GET: only sent when typed, so an empty field never clears it.
    if (v.adminPhone.trim()) body.adminPhone = v.adminPhone.trim();
    if (this.newLogo()) body.logoBase64 = this.newLogo();

    this.isSaving.set(true);
    this._profile.updateProfile(body).subscribe({
      next: (res) => {
        this.isSaving.set(false);
        const current = this.profile();
        const updated: DeliveryCompanyProfile | null =
          res?.data ?? (current ? { ...current, ...body, logoUrl: current.logoUrl } : null);
        this.profile.set(updated);
        this.logoFailed.set(false);
        this._userData.updateDeliverySession({
          nameAr: updated?.nameAr ?? null,
          nameEn: updated?.nameEn ?? null,
          email: updated?.email ?? null,
          ...(updated?.logoUrl ? { logoUrl: updated.logoUrl } : {}),
        });
        this.editing.set(false);
        this.newLogo.set(null);
        this._toast.success(res?.message || 'تم تحديث بيانات الشركة');
        // A new logo's path only comes back from the server.
        if (body.logoBase64 && !res?.data) this.load();
      },
      error: (err) => {
        this.isSaving.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر تحديث بيانات الشركة'));
      },
    });
  }

  load(): void {
    this.isLoading.set(true);
    this.hasError.set(false);
    this._profile.getProfile().subscribe({
      next: (p) => {
        this.isLoading.set(false);
        this.logoFailed.set(false);
        this.profile.set(p);
        if (!p) this.hasError.set(true);
      },
      error: () => {
        this.isLoading.set(false);
        this.hasError.set(true);
      },
    });
  }
}
