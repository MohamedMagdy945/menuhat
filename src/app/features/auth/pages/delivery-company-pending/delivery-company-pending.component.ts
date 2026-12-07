import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastService } from '../../../../core/services/toast.service';
import { DeliveryAuthService } from '../../services/delivery-auth.service';
import { DeliveryPendingService } from '../../services/delivery-pending.service';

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
  private readonly _pending = inject(DeliveryPendingService);

  private readonly _query = inject(ActivatedRoute).snapshot.queryParamMap;
  /** From the query, else the registration saved in localStorage (website reopened later). */
  private readonly _saved = this._pending.get();
  readonly email = this._query.get('email') || this._saved?.email || '';
  readonly name = this._query.get('name') || this._saved?.name || 'شركة التوصيل';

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
          this._pending.goToLogin(this.email);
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

  /** Exit: stop waiting for this company on this browser. */
  leave(): void {
    this._pending.clear();
    this._router.navigate(['/login-delivery-company']);
  }
}
