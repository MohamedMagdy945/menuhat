import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ToastService } from '../../../../core/services/toast.service';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { LoadingButtonComponent } from '../../../../shared/components/loading-button/loading-button.component';
import { DeliveryAuthService } from '../../services/delivery-auth.service';

/**
 * Delivery company registration, step 1 — `/delivery-company-send-email-otp`
 * (from "سجل كشركة توصيل" on /login-delivery-company).
 * POST /DeliveryCompany/SendGamilOtp `{ email, appId: 0, isForRegister: true }` → `{ message, data: true }`.
 */
@Component({
  selector: 'app-delivery-company-send-email-otp',
  imports: [ReactiveFormsModule, RouterLink, FormInputComponent, LoadingButtonComponent],
  templateUrl: './delivery-company-send-email-otp.component.html',
  styleUrl: '../login/login.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryCompanySendEmailOtpComponent {
  private readonly _auth = inject(DeliveryAuthService);
  private readonly _toast = inject(ToastService);
  private readonly _router = inject(Router);

  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly validationMessages = {
    email: {
      required: 'البريد الإلكتروني مطلوب',
      email: 'يرجى إدخال بريد إلكتروني صحيح',
    },
  };

  constructor() {
    this.form.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.errorMessage() && this.errorMessage.set(''));
  }

  onSubmit(): void {
    if (this.isLoading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const email = this.form.getRawValue().email.trim();
    this.isLoading.set(true);
    this.errorMessage.set('');

    this._auth.sendRegisterOtp({ email, appId: 0, isForRegister: true }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res?.data !== true) {
          this.errorMessage.set(res?.message || 'تعذر إرسال رمز التحقق، يرجى المحاولة مجدداً');
          return;
        }
        this._toast.success('تم إرسال رمز التحقق إلى بريدك الإلكتروني');
        this._router.navigate(['/delivery-company-validate-email-otp'], { queryParams: { email } });
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err?.error?.message ||
            (typeof err?.error === 'string' ? err.error : null) ||
            'حدث خطأ أثناء إرسال الرمز، يرجى المحاولة مرة أخرى',
        );
      },
    });
  }
}
