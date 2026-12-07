import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { ToastService } from '../../../core/services/toast.service';
import { UserDataService } from '../../../core/services/userData.service';
import { DeliveryPendingRegistration } from '../models/delivery-pending-registration.model';
import { DeliveryAuthService } from './delivery-auth.service';

const PENDING_KEY = 'deliveryPending';

/**
 * Remembers a delivery company that registered (or signed in) before the admin approved it, so the
 * approval is checked again whenever the website is opened (GET /DeliveryCompany/CheckActivation).
 */
@Injectable({
  providedIn: 'root',
})
export class DeliveryPendingService {
  private readonly _auth = inject(DeliveryAuthService);
  private readonly _userData = inject(UserDataService);
  private readonly _router = inject(Router);
  private readonly _toast = inject(ToastService);

  get(): DeliveryPendingRegistration | null {
    try {
      const saved = JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null');
      return typeof saved?.email === 'string' && saved.email
        ? { email: saved.email, name: saved.name ?? null }
        : null;
    } catch {
      return null;
    }
  }

  clear(): void {
    localStorage.removeItem(PENDING_KEY);
  }

  /** Save the pending company and show the pending-approval page. */
  open(entry: DeliveryPendingRegistration): void {
    localStorage.setItem(PENDING_KEY, JSON.stringify(entry));
    this._router.navigate(['/delivery-company-pending'], {
      queryParams: { email: entry.email, name: entry.name || null },
    });
  }

  /** Approved → forget it and open the delivery sign-in with the email filled in. */
  goToLogin(email: string): void {
    this.clear();
    this._toast.success('تم تفعيل حساب شركتك، يمكنك تسجيل الدخول الآن');
    this._router.navigate(['/login-delivery-company'], { queryParams: { email } });
  }

  /**
   * Called once when the app starts: if a company is still waiting, ask the backend again.
   * Approved → sign-in page; still waiting → pending page. Skipped while anyone is signed in.
   */
  checkOnStartup(): void {
    const pending = this.get();
    if (!pending) return;
    if (this._userData.deliverySession()) {
      this.clear();
      return;
    }
    if (this._userData.getToken()) return;

    this._auth.checkActivation(pending.email).subscribe({
      next: (active) => {
        if (active) {
          this.goToLogin(pending.email);
        } else if (!this._router.url.startsWith('/delivery-company-pending')) {
          this.open(pending);
        }
      },
      // Unknown email (404) → nothing to wait for any more.
      error: (err) => err?.status === 404 && this.clear(),
    });
  }
}
