import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, timer } from 'rxjs';
import { ToastService } from '../../../../core/services/toast.service';
import { LoadingButtonComponent } from '../../../../shared/components/loading-button/loading-button.component';
import { DeliveryAuthService } from '../../services/delivery-auth.service';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 55;

/**
 * Delivery company registration, step 2 — `/delivery-company-validate-email-otp?email=`.
 * POST /DeliveryCompany/ValidateGamilOtp `{ email, otp, appId: 0 }`; resend reuses SendGamilOtp.
 */
@Component({
  selector: 'app-delivery-company-validate-email-otp',
  imports: [RouterLink, LoadingButtonComponent],
  templateUrl: './delivery-company-validate-email-otp.component.html',
  styleUrl: '../login/login.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryCompanyValidateEmailOtpComponent {
  private readonly _auth = inject(DeliveryAuthService);
  private readonly _router = inject(Router);
  private readonly _toast = inject(ToastService);

  private readonly _inputs = viewChildren<ElementRef<HTMLInputElement>>('otpInput');
  private _timerSub?: Subscription;

  readonly email = signal<string>(inject(ActivatedRoute).snapshot.queryParamMap.get('email') ?? '');
  readonly digits = signal<string[]>(Array(OTP_LENGTH).fill(''));
  readonly timeLeft = signal(RESEND_SECONDS);
  readonly isLoading = signal(false);
  readonly isResending = signal(false);
  readonly errorMessage = signal('');

  readonly code = computed(() => this.digits().join(''));
  readonly canVerify = computed(
    () => this.code().length === OTP_LENGTH && !!this.email() && !this.isLoading(),
  );
  readonly timeLabel = computed(() => `00:${String(this.timeLeft()).padStart(2, '0')}`);

  constructor() {
    if (!this.email()) {
      this._router.navigate(['/delivery-company-send-email-otp']);
      return;
    }
    this._startTimer();
    inject(DestroyRef).onDestroy(() => this._timerSub?.unsubscribe());
  }

  onInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const value = input.value.replace(/\D/g, '');
    this.errorMessage.set('');

    // Paste / autofill of several digits: spread them from this box onwards.
    if (value.length > 1) {
      const next = [...this.digits()];
      value
        .slice(0, OTP_LENGTH - index)
        .split('')
        .forEach((d, i) => (next[index + i] = d));
      this.digits.set(next);
      this._syncInputs();
      this._focus(Math.min(index + value.length, OTP_LENGTH - 1));
      return;
    }

    this.digits.update((d) => d.map((v, i) => (i === index ? value : v)));
    input.value = value;
    if (value && index < OTP_LENGTH - 1) this._focus(index + 1);
  }

  onKeyDown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace' && !this.digits()[index] && index > 0) {
      event.preventDefault();
      this.digits.update((d) => d.map((v, i) => (i === index - 1 ? '' : v)));
      this._syncInputs();
      this._focus(index - 1);
    } else if (event.key === 'Enter' && this.canVerify()) {
      this.onVerify();
    }
  }

  onVerify(): void {
    if (!this.canVerify()) return;
    this.isLoading.set(true);
    this.errorMessage.set('');

    this._auth.validateRegisterOtp({ email: this.email(), otp: this.code(), appId: 0 }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res?.data === false) {
          this.errorMessage.set(res?.message || 'رمز التحقق غير صحيح');
          return;
        }
        this._toast.success('تم التحقق من البريد الإلكتروني بنجاح');
        this._router.navigate(['/register-delivery-company'], {
          queryParams: { email: this.email() },
        });
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err?.error?.message ||
            (typeof err?.error === 'string' ? err.error : null) ||
            'رمز التحقق غير صحيح',
        );
      },
    });
  }

  resend(): void {
    if (this.isResending() || this.timeLeft() > 0) return;
    this.isResending.set(true);
    this._auth.sendRegisterOtp({ email: this.email(), appId: 0, isForRegister: true }).subscribe({
      next: () => {
        this.isResending.set(false);
        this.digits.set(Array(OTP_LENGTH).fill(''));
        this._syncInputs();
        this.errorMessage.set('');
        this._startTimer();
        this._toast.info('تم إرسال رمز تحقق جديد إلى بريدك الإلكتروني');
      },
      error: (err: HttpErrorResponse) => {
        this.isResending.set(false);
        this._toast.error(err?.error?.message || 'حدث خطأ أثناء إعادة إرسال الرمز');
      },
    });
  }

  private _startTimer(): void {
    this._timerSub?.unsubscribe();
    this.timeLeft.set(RESEND_SECONDS);
    this._timerSub = timer(1000, 1000).subscribe(() => {
      this.timeLeft.update((t) => Math.max(t - 1, 0));
      if (this.timeLeft() === 0) this._timerSub?.unsubscribe();
    });
  }

  private _syncInputs(): void {
    const d = this.digits();
    this._inputs().forEach((ref, i) => (ref.nativeElement.value = d[i]));
  }

  private _focus(index: number): void {
    const el = this._inputs()[index]?.nativeElement;
    el?.focus();
    el?.select();
  }
}
