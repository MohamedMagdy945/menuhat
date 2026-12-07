import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { DeliverySession } from '../../../../core/models/delivery-session.model';
import { ToastService } from '../../../../core/services/toast.service';
import { UserDataService } from '../../../../core/services/userData.service';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { LoadingButtonComponent } from '../../../../shared/components/loading-button/loading-button.component';
import { DeliveryCompanyAccount } from '../../models/delivery-company-account.model';
import { DeliveryDriverAccount } from '../../models/delivery-driver-account.model';
import { DeliveryLoginResponse } from '../../models/delivery-login-response.model';
import { DeliveryAuthService } from '../../services/delivery-auth.service';
import { DeliveryPendingService } from '../../services/delivery-pending.service';

/**
 * Delivery companies sign-in — `/login-delivery-company` (from the login page card).
 * Toggle شركة / مندوب → POST /DeliveryCompany/login?IsDelivery=false|true; on success the
 * session is stored through UserDataService.setDeliverySession and the user goes to /delivery-company.
 */
@Component({
  selector: 'app-login-delivery-company',
  imports: [ReactiveFormsModule, RouterLink, FormInputComponent, LoadingButtonComponent],
  templateUrl: './login-delivery-company.component.html',
  styleUrl: '../login/login.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginDeliveryCompanyComponent {
  private readonly _auth = inject(DeliveryAuthService);
  private readonly _userData = inject(UserDataService);
  private readonly _router = inject(Router);
  private readonly _toast = inject(ToastService);
  private readonly _pending = inject(DeliveryPendingService);

  /** شركة (company) or مندوب (driver). */
  readonly accountType = signal<'company' | 'driver'>('company');
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  readonly form = inject(FormBuilder).nonNullable.group({
    // Filled in when coming from the "account activated" redirect (?email=).
    emailOrPhone: [
      inject(ActivatedRoute).snapshot.queryParamMap.get('email') ?? '',
      Validators.required,
    ],
    password: ['', Validators.required],
  });

  readonly identifierLabel = computed(() =>
    this.accountType() === 'company'
      ? 'البريد الإلكتروني أو هاتف المسؤول'
      : 'رقم الهاتف أو البريد الإلكتروني',
  );
  readonly identifierPlaceholder = computed(() =>
    this.accountType() === 'company' ? 'أدخل البريد الإلكتروني' : 'أدخل رقم الهاتف',
  );

  readonly validationMessages = {
    emailOrPhone: { required: 'البريد الإلكتروني أو رقم الهاتف مطلوب' },
    password: { required: 'كلمة المرور مطلوبة' },
  };

  constructor() {
    this.form.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.errorMessage() && this.errorMessage.set(''));
  }

  setType(type: 'company' | 'driver'): void {
    if (this.accountType() === type || this.isLoading()) return;
    this.accountType.set(type);
    this.errorMessage.set('');
  }

  onSubmit(): void {
    if (this.isLoading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const body = { emailOrPhone: v.emailOrPhone.trim(), password: v.password };
    const isCompany = this.accountType() === 'company';
    const request$: Observable<
      DeliveryLoginResponse<DeliveryCompanyAccount | DeliveryDriverAccount>
    > = isCompany ? this._auth.loginCompany(body) : this._auth.loginDriver(body);

    this.isLoading.set(true);
    this.errorMessage.set('');
    request$.subscribe({
      next: (res) => {
        this.isLoading.set(false);
        const data = res?.data;
        if (!data?.token) {
          this.errorMessage.set(res?.message || 'تعذر تسجيل الدخول، تحقق من البيانات');
          return;
        }
        // A company not yet approved by the admin (authorize: false) or deactivated never gets a
        // session / the sidebar layout — it waits on the pending page instead.
        const company = isCompany ? (data as DeliveryCompanyAccount) : null;
        if (company && (company.authorize !== true || company.isActive === false)) {
          this._pending.open({ email: company.email || body.emailOrPhone, name: company.nameAr });
          return;
        }
        if (data.isActive === false) {
          this.errorMessage.set('هذا الحساب غير مفعّل، يرجى التواصل مع الإدارة');
          return;
        }
        this._userData.setDeliverySession(
          isCompany
            ? toCompanySession(data as DeliveryCompanyAccount)
            : toDriverSession(data as DeliveryDriverAccount),
          data.token,
        );
        this._pending.clear();
        this._toast.success('تم تسجيل الدخول بنجاح');
        this._router.navigate(['/delivery-company']);
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err?.error?.message ||
            (typeof err?.error === 'string' ? err.error : null) ||
            (err?.status === 401 || err?.status === 400
              ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
              : null) ||
            'تعذر تسجيل الدخول، يرجى المحاولة مجدداً',
        );
      },
    });
  }
}

function toCompanySession(a: DeliveryCompanyAccount): DeliverySession {
  return {
    kind: 'company',
    id: a.id,
    deliveryCompanyId: a.id,
    nameAr: a.nameAr,
    nameEn: a.nameEn,
    email: a.email,
    phone: a.contactPhone,
    logoUrl: a.logoUrl,
  };
}

function toDriverSession(a: DeliveryDriverAccount): DeliverySession {
  return {
    kind: 'driver',
    id: a.driverId,
    deliveryCompanyId: a.deliveryCompanyId,
    nameAr: a.nameAr,
    nameEn: a.nameEn,
    email: null,
    phone: a.phone,
    logoUrl: null,
  };
}
