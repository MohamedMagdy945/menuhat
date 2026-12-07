import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastService } from '../../../../core/services/toast.service';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { LoadingButtonComponent } from '../../../../shared/components/loading-button/loading-button.component';
import { DeliveryCompanyRegisterRequest } from '../../models/delivery-company-register-request.model';
import { DeliveryAuthService } from '../../services/delivery-auth.service';
import { DeliveryPendingService } from '../../services/delivery-pending.service';

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

/** Group validator: password === confirmPassword (error set on confirmPassword). */
function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const confirm = group.get('confirmPassword');
  if (!confirm) return null;
  const mismatch = !!confirm.value && group.get('password')?.value !== confirm.value;
  const { mismatch: _old, ...rest } = confirm.errors ?? {};
  confirm.setErrors(
    mismatch ? { ...rest, mismatch: true } : Object.keys(rest).length ? rest : null,
  );
  return null;
}

/**
 * Delivery company registration, step 3 — `/register-delivery-company?email=` (after ValidateGamilOtp).
 * POST /DeliveryCompany/Register (DeliveryCompanyDto) → `{ message, data: string }`, then the pending-approval page.
 */
@Component({
  selector: 'app-register-delivery-company',
  imports: [ReactiveFormsModule, RouterLink, FormInputComponent, LoadingButtonComponent],
  templateUrl: './register-delivery-company.component.html',
  styleUrl: '../login/login.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterDeliveryCompanyComponent {
  private readonly _auth = inject(DeliveryAuthService);
  private readonly _router = inject(Router);
  private readonly _toast = inject(ToastService);
  private readonly _pending = inject(DeliveryPendingService);

  /** Verified in the previous step — not editable here. */
  readonly email = inject(ActivatedRoute).snapshot.queryParamMap.get('email') ?? '';

  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  /** Data URL of the chosen logo (sent as `logoBase64`). */
  readonly logo = signal<string | null>(null);

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      nameAr: ['', [Validators.required, Validators.maxLength(100)]],
      nameEn: ['', Validators.maxLength(100)],
      userName: ['', [Validators.required, Validators.maxLength(100)]],
      taxNumber: ['', Validators.maxLength(50)],
      commercialRegister: ['', Validators.maxLength(50)],
      baseWebsiteUrl: [
        '',
        [Validators.maxLength(100), Validators.pattern(/^(https?:\/\/)?[^\s.]+\.[^\s]+$/i)],
      ],
      password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  readonly validationMessages = {
    nameAr: { required: 'اسم الشركة بالعربية مطلوب', maxlength: 'الحد الأقصى 100 حرف' },
    nameEn: { maxlength: 'الحد الأقصى 100 حرف' },
    userName: { required: 'اسم المستخدم مطلوب', maxlength: 'الحد الأقصى 100 حرف' },
    taxNumber: { maxlength: 'الحد الأقصى 50 حرف' },
    commercialRegister: { maxlength: 'الحد الأقصى 50 حرف' },
    baseWebsiteUrl: { pattern: 'يرجى إدخال رابط صحيح', maxlength: 'الحد الأقصى 100 حرف' },
    password: {
      required: 'كلمة المرور مطلوبة',
      minlength: 'كلمة المرور 6 أحرف على الأقل',
      maxlength: 'الحد الأقصى 100 حرف',
    },
    confirmPassword: {
      required: 'تأكيد كلمة المرور مطلوب',
      mismatch: 'كلمتا المرور غير متطابقتين',
    },
  };

  constructor() {
    if (!this.email) {
      this._router.navigate(['/delivery-company-send-email-otp']);
      return;
    }
    this.form.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.errorMessage() && this.errorMessage.set(''));
  }

  onLogoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this._toast.warning('يرجى اختيار ملف صورة صالح');
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      this._toast.warning('حجم الشعار يجب ألا يتجاوز 2 ميجابايت');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => this.logo.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  removeLogo(): void {
    this.logo.set(null);
  }

  onSubmit(): void {
    if (this.isLoading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const optional = (s: string) => s.trim() || null;
    const body: DeliveryCompanyRegisterRequest = {
      nameAr: v.nameAr.trim(),
      nameEn: optional(v.nameEn),
      logoBase64: this.logo(),
      taxNumber: optional(v.taxNumber),
      commercialRegister: optional(v.commercialRegister),
      baseWebsiteUrl: optional(v.baseWebsiteUrl),
      email: this.email,
      userName: v.userName.trim(),
      password: v.password,
    };

    this.isLoading.set(true);
    this.errorMessage.set('');
    this._auth.registerCompany(body).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this._toast.success(res?.message || 'تم تسجيل الشركة بنجاح');
        this._pending.open({ email: this.email, name: body.nameAr });
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err?.error?.message ||
            (typeof err?.error === 'string' ? err.error : null) ||
            'تعذر تسجيل الشركة، يرجى المحاولة مجدداً',
        );
      },
    });
  }
}
