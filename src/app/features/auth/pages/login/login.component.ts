import { Component, inject, OnInit, signal, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { catchError, of } from 'rxjs';
import { PhoneVerificationService } from '../../services/phone-verification.service';
import { OwnerOnboardingService } from '../../services/owner-onboarding.service';
import { HttpErrorResponse } from '@angular/common/http';
import { USER_TYPES } from '../../../../core/constants/user-types.constants';
import { LoginService } from '../../services/login.service';
import { LoginRequest } from '../../models/login-request.model';
import { LoginResponse } from '../../models/login-response.model';
import { UserDataService } from '../../../../core/services/userData.service';
import { FormInputComponent } from '../../../../shared/components/form-input/form-input.component';
import { LoadingButtonComponent } from '../../../../shared/components/loading-button/loading-button.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    FormInputComponent,
    LoadingButtonComponent,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {

  private readonly _fb = inject(FormBuilder);
  private readonly _AuthServices = inject(LoginService);
  private readonly _Router = inject(Router);
  private readonly _userDataService = inject(UserDataService);
  private readonly _cdr = inject(ChangeDetectorRef);
  private readonly _phone = inject(PhoneVerificationService);
  private readonly _route = inject(ActivatedRoute);
  private readonly _onboarding = inject(OwnerOnboardingService);

  loginForm!: FormGroup;
  isLoading = signal<boolean>(false);
  errorMessage = signal<string>('');
  appId = 2;

  readonly validationMessages = {
    mobile: {
      required: 'البريد الإلكتروني أو رقم الهاتف مطلوب',
      email: 'يرجى إدخال بريد إلكتروني صحيح',
      pattern: 'يرجى إدخال رقم هاتف صحيح أو بريد إلكتروني صالح'
    },
    password: {
      required: 'كلمة المرور مطلوبة'
    }
  };

  ngOnInit(): void {
    this.loginForm = this._fb.group({
      mobile: ['', [Validators.required]],
      password: ['', [Validators.required]]
    });

    // Coming from the owner registration: prefill the new username.
    const username = this._route.snapshot.queryParamMap.get('username');
    if (username) this.loginForm.patchValue({ mobile: username });

    this.loginForm.valueChanges.subscribe(() => {
      if (this.errorMessage()) {
        this.errorMessage.set('');
        this._cdr.detectChanges();
      }
    });
  }

  get mobileControl() {
    return this.loginForm.get('mobile');
  }

  get passwordControl() {
    return this.loginForm.get('password');
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    const loginData: LoginRequest = {
      appId: this.appId,
      mobile: this.loginForm.value.mobile,
      password: this.loginForm.value.password
    };

    this._AuthServices.login(loginData)
      .subscribe({
        next: (res: LoginResponse) => {
          if (res && res.data) {
            this._userDataService.setUserData(res.data, res.data.token);

            if (res.data.userTypeId === USER_TYPES.admin) {
              // Platform admin -> admin panel layout
              this.isLoading.set(false);
              this._Router.navigate(['/admin']);
              return;
            }

            const isOwner = res.data.userTypeId === USER_TYPES.owner || !!res.data.businessOwner;

            if (isOwner) {
              // Kept in memory for the background re-login after the restaurant is created.
              this._onboarding.remember(loginData.mobile, loginData.password);
              this.continueOwner(res.data.token, res.data.menuId);
              return;
            }
            // Regular user / customer -> go to home
            this.isLoading.set(false);
            this._Router.navigate(['/home']);
          } else {
            this.isLoading.set(false);
            this.errorMessage.set(res?.message || 'تعذر تسجيل الدخول، يرجى التحقق من صحة البيانات والمحاولة مجدداً');
            this._cdr.detectChanges();
          }
        },
        error: (err: HttpErrorResponse) => {
          this.isLoading.set(false);
          const message =
            err?.error?.message ||
            (typeof err?.error === 'string' ? err.error : null) ||
            (err?.status === 401 ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة' : null) ||
            'تعذر تسجيل الدخول، يرجى التحقق من صحة البيانات والمحاولة مجدداً';
          this.errorMessage.set(message);
          this._cdr.detectChanges();
        }
      });
  }

  /**
   * Owner sign-up steps after the first login: verify a mobile number
   * (/send-mobile-verification) → create the restaurant (/create-restaurant) → /dashboard.
   */
  private continueOwner(token: string, menuId?: number | null): void {
    this._phone
      .getVerifiedNumbers(this.appId)
      .pipe(catchError(() => of<string[] | null>(null)))
      .subscribe((numbers) => {
        if (numbers && numbers.length === 0) {
          this.isLoading.set(false);
          this._Router.navigate(['/send-mobile-verification'], { queryParams: { role: 'owner' } });
          return;
        }
        if (menuId) {
          this.isLoading.set(false);
          this._onboarding.clear();
          this._Router.navigate(['/dashboard']);
          return;
        }
        // No menuId in the login response: ask the dashboard whether a restaurant exists.
        this._AuthServices.getOwnerDashboard(token).subscribe({
          next: (dashRes) => {
            this.isLoading.set(false);
            const missing = dashRes && (dashRes.isSuccess === false || dashRes.status === false);
            if (!missing) this._onboarding.clear();
            this._Router.navigate([missing ? '/create-restaurant' : '/dashboard']);
          },
          error: () => {
            this.isLoading.set(false);
            this._Router.navigate(['/create-restaurant']);
          },
        });
      });
  }
}

export { LoginComponent as Login };

