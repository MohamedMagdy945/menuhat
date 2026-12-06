import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastService } from '../../../../core/services/toast.service';
import { DeliveryAuthService } from '../../services/delivery-auth.service';

/**
 * Delivery company waiting for admin approval — `/delivery-company-pending?email=&name=`.
 * Opened after RegisterDeliveryCompany and when an inactive company signs in.
 * "تحديث الحالة" → GET /DeliveryCompany/CheckActivation?gmail= ; once active → back to sign-in.
 */
@Component({
  selector: 'app-delivery-company-pending',
  templateUrl: './delivery-company-pending.component.html',
  styleUrl: '../login/login.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryCompanyPendingComponent {
  private readonly _auth = inject(DeliveryAuthService);
  private readonly _router = inject(Router);
  private readonly _toast = inject(ToastService);

  private readonly _query = inject(ActivatedRoute).snapshot.queryParamMap;
  readonly email = this._query.get('email') ?? '';
  readonly name = this._query.get('name') || 'شركة التوصيل';

  readonly isChecking = signal(false);

  constructor() {
    if (!this.email) {
      this._router.navigate(['/login-delivery-company']);
      return;
    }
    // The admin may already have approved it (e.g. on a later visit).
    this.checkStatus(true);
  }

  checkStatus(silent = false): void {
    if (this.isChecking()) return;
    this.isChecking.set(true);
    this._auth.checkActivation(this.email).subscribe({
      next: (active) => {
        this.isChecking.set(false);
        if (active) {
          this._toast.success('تم تفعيل حسابك، يمكنك تسجيل الدخول الآن');
          this._router.navigate(['/login-delivery-company']);
        } else if (!silent) {
          this._toast.info('حسابك ما زال في انتظار موافقة الإدارة');
        }
      },
      error: (err: HttpErrorResponse) => {
        this.isChecking.set(false);
        if (!silent) this._toast.error(err?.error?.message || 'تعذر التحقق من حالة الحساب');
      },
    });
  }

  leave(): void {
    this._router.navigate(['/login-delivery-company']);
  }
}
