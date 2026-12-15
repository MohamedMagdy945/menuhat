import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, timer } from 'rxjs';
import { ToastService } from '../../../../core/services/toast.service';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { LoadingButtonComponent } from '../../../../shared/components/loading-button/loading-button.component';
import { PasswordResetService } from '../../services/password-reset.service';

const APP_ID = 2;
const RESEND_SECONDS = 55;

/** Group validator: newPassword === confirmPass (error set on confirmPass). */
function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const confirm = group.get('confirmPass');
  if (!confirm) return null;
  const mismatch = !!confirm.value && group.get('newPassword')?.value !== confirm.value;
  const { mismatch: _old, ...rest } = confirm.errors ?? {};
  confirm.setErrors(
    mismatch ? { ...rest, mismatch: true } : Object.keys(rest).length ? rest : null,
  );
  return null;
}

function errorText(err: HttpErrorResponse, fallback: string): string {
  const e = err?.error;
  if (typeof e === 'string' && e.trim()) return e;
  if (e?.message) return e.message;
  const first = e?.errors && Object.values(e.errors)[0];
  if (Array.isArray(first) && first[0]) return String(first[0]);
  return fallback;
}

/**
 * `/forget-password` (from "نسيت كلمة المرور؟" on /login).
 * Step 1: POST /Auth/SendOtp `{ email, appId: 2, isForRegister: false }`.
 * Step 2: POST /Auth/forgetPassword `{ appId: 2, email, otp, newPassword, confirmPass }` → /login.
 */
@Component({
  selector: 'app-forget-password',
  imports: [ReactiveFormsModule, RouterLink, FormInputComponent, LoadingButtonComponent],
  templateUrl: './forget-password.component.html',
  styleUrl: '../login/login.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgetPasswordComponent {
  private readonly _auth = inject(PasswordResetService);
  private readonly _toast = inject(ToastService);
  private readonly _router = inject(Router);
  private readonly _fb = inject(FormBuilder).nonNullable;
  private _timerSub?: Subscription;

  readonly step = signal<'email' | 'reset'>('email');
  readonly email = signal('');
  readonly isLoading = signal(false);
  readonly isResending = signal(false);
  readonly errorMessage = signal('');
  readonly timeLeft = signal(0);

  readonly emailForm = this._fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly resetForm = this._fb.group(
    {
      otp: ['', [Validators.required, Validators.pattern(/^\d{4,8}$/)]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPass: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  readonly validationMessages = {
    email: {
      required: 'البريد الإلكتروني مطلوب',
      email: 'يرجى إدخال بريد إلكتروني صحيح',
    },
    otp: {
      required: 'رمز التحقق مطلوب',
      pattern: 'رمز التحقق أرقام فقط',
    },
    newPassword: {
      required: 'كلمة المرور الجديدة مطلوبة',
      minlength: 'كلمة المرور 8 أحرف على الأقل',
    },
    confirmPass: {
      required: 'تأكيد كلمة المرور مطلوب',
      mismatch: 'كلمتا المرور غير متطابقتين',
    },
  };

  constructor() {
    const email = inject(ActivatedRoute).snapshot.queryParamMap.get('email');
    if (email) this.emailForm.setValue({ email });

    this.emailForm.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.errorMessage() && this.errorMessage.set(''));
    this.resetForm.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.errorMessage() && this.errorMessage.set(''));
    inject(DestroyRef).onDestroy(() => this._timerSub?.unsubscribe());
  }

  sendCode(): void {
    if (this.isLoading()) return;
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }
    const email = this.emailForm.getRawValue().email.trim();
    this.isLoading.set(true);
    this.errorMessage.set('');
    this._auth.sendOtp({ email, appId: APP_ID, isForRegister: false }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res?.data === false) {
          this.errorMessage.set(res?.message || 'تعذر إرسال رمز التحقق، يرجى المحاولة مجدداً');
          return;
        }
        this.email.set(email);
        this.resetForm.reset();
        this.step.set('reset');
        this._startTimer();
        this._toast.success('تم إرسال رمز التحقق إلى بريدك الإلكتروني');
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(errorText(err, 'حدث خطأ أثناء إرسال الرمز، يرجى المحاولة مرة أخرى'));
      },
    });
  }

  resend(): void {
    if (this.isResending() || this.timeLeft() > 0) return;
    this.isResending.set(true);
    this._auth.sendOtp({ email: this.email(), appId: APP_ID, isForRegister: false }).subscribe({
      next: () => {
        this.isResending.set(false);
        this._startTimer();
        this._toast.success('تم إعادة إرسال رمز التحقق');
      },
      error: (err: HttpErrorResponse) => {
        this.isResending.set(false);
        this._toast.error(errorText(err, 'تعذر إعادة إرسال الرمز'));
      },
    });
  }

  changeEmail(): void {
    if (this.isLoading()) return;
    this._timerSub?.unsubscribe();
    this.timeLeft.set(0);
    this.errorMessage.set('');
    this.step.set('email');
  }

  resetPassword(): void {
    if (this.isLoading()) return;
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }
    const { otp, newPassword, confirmPass } = this.resetForm.getRawValue();
    this.isLoading.set(true);
    this.errorMessage.set('');
    this._auth
      .resetPassword({
        appId: APP_ID,
        email: this.email(),
        otp: otp.trim(),
        newPassword,
        confirmPass,
      })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res?.data === false) {
            this.errorMessage.set(res?.message || 'تعذر تغيير كلمة المرور');
            return;
          }
          this._toast.success('تم تغيير كلمة المرور بنجاح، يمكنك تسجيل الدخول الآن');
          this._router.navigate(['/login']);
        },
        error: (err: HttpErrorResponse) => {
          this.isLoading.set(false);
          this.errorMessage.set(errorText(err, 'تعذر تغيير كلمة المرور، تأكد من رمز التحقق'));
        },
      });
  }

  private _startTimer(): void {
    this._timerSub?.unsubscribe();
    this.timeLeft.set(RESEND_SECONDS);
    this._timerSub = timer(1000, 1000).subscribe(() => {
      this.timeLeft.update((t) => Math.max(0, t - 1));
      if (this.timeLeft() === 0) this._timerSub?.unsubscribe();
    });
  }
}
