import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { DASHBOARD_API_ENDPOINTS } from '../../../core/constants/dashboard-api.constants';
import { SubscriptionInfo } from './models/subscription-info.model';
import { SubscriptionPlan } from './models/subscription-plan.model';
import { SubscriptionRequest } from './models/subscription-request.model';

/**
 * Owner subscriptions (LicensePricing): plans, the current status (also read by the sidebar for
 * the free-trial badge) and the subscription request.
 */
@Injectable({
  providedIn: 'root',
})
export class SubscriptionsService {
  private readonly _http = inject(HttpClient);

  /** Last GET /LicensePricing/GetRequestInfo result (null until loaded). */
  readonly info = signal<SubscriptionInfo | null>(null);

  /** GET /LicensePricing/GetServicePricing — sorted by period. */
  getPlans(): Observable<SubscriptionPlan[]> {
    return this._http.get<any>(DASHBOARD_API_ENDPOINTS.subscriptionPlans).pipe(
      map((res) => {
        const list = res?.data ?? res;
        return (Array.isArray(list) ? (list as SubscriptionPlan[]) : [])
          .map((p) => ({ ...p, price: Number(p.price) || 0 }))
          .sort((a, b) => a.licenseTypeId - b.licenseTypeId);
      }),
    );
  }

  /** GET /LicensePricing/GetRequestInfo — also stored in `info`. */
  getInfo(): Observable<SubscriptionInfo | null> {
    return this._http.get<any>(DASHBOARD_API_ENDPOINTS.subscriptionInfo).pipe(
      map((res) => (res?.data ?? res ?? null) as SubscriptionInfo | null),
      tap((info) => this.info.set(info)),
    );
  }

  /** Loads the status once (for the sidebar); errors are ignored there. */
  loadInfo(): void {
    if (this.info()) return;
    this.getInfo().subscribe({ error: () => {} });
  }

  /** POST /LicensePricing/SubscriptionRequest */
  requestSubscription(body: SubscriptionRequest): Observable<any> {
    return this._http.post<any>(DASHBOARD_API_ENDPOINTS.subscriptionRequest, body);
  }
}
