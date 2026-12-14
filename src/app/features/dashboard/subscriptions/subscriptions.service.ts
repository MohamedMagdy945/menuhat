import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { DASHBOARD_API_ENDPOINTS } from '../../../core/constants/dashboard-api.constants';
import { SubscriptionAudience } from './models/subscription-audience.model';
import { SubscriptionInfo } from './models/subscription-info.model';
import { SubscriptionPlan } from './models/subscription-plan.model';
import { SubscriptionRequest } from './models/subscription-request.model';

const ENDPOINTS: Record<SubscriptionAudience, { info: string; request: string }> = {
  owner: {
    info: DASHBOARD_API_ENDPOINTS.subscriptionInfo,
    request: DASHBOARD_API_ENDPOINTS.subscriptionRequest,
  },
  delivery: {
    info: DASHBOARD_API_ENDPOINTS.deliverySubscriptionInfo,
    request: DASHBOARD_API_ENDPOINTS.deliverySubscriptionRequest,
  },
};

/**
 * Subscriptions (LicensePricing) for the owner and for delivery companies: plans (shared
 * GetServicePricing), the current status (the owner's is also read by the dashboard sidebar for
 * the free-trial badge) and the subscription request.
 */
@Injectable({
  providedIn: 'root',
})
export class SubscriptionsService {
  private readonly _http = inject(HttpClient);

  /** Owner's last GetRequestInfo result (null until loaded). */
  readonly info = signal<SubscriptionInfo | null>(null);
  /** Delivery company's last GetDeliveryCompanyRequestInfo result. */
  readonly deliveryInfo = signal<SubscriptionInfo | null>(null);

  infoOf(audience: SubscriptionAudience) {
    return audience === 'delivery' ? this.deliveryInfo : this.info;
  }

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

  /** GetRequestInfo (owner) / GetDeliveryCompanyRequestInfo (delivery) — also stored. */
  getInfo(audience: SubscriptionAudience = 'owner'): Observable<SubscriptionInfo | null> {
    return this._http.get<any>(ENDPOINTS[audience].info).pipe(
      map((res) => (res?.data ?? res ?? null) as SubscriptionInfo | null),
      tap((info) => this.infoOf(audience).set(info)),
    );
  }

  /** Loads the owner status once (for the sidebar); errors are ignored there. */
  loadInfo(): void {
    if (this.info()) return;
    this.getInfo().subscribe({ error: () => {} });
  }

  /** POST SubscriptionRequest (owner) / SubscriptionDeliveryCompanyRequest (delivery). */
  requestSubscription(
    body: SubscriptionRequest,
    audience: SubscriptionAudience = 'owner',
  ): Observable<any> {
    return this._http.post<any>(ENDPOINTS[audience].request, body);
  }
}
