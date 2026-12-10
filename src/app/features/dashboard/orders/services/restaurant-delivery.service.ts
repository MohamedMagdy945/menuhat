import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { DASHBOARD_API_ENDPOINTS } from '../../../../core/constants/dashboard-api.constants';
import { environment } from '../../../../core/environments/environment';
import { DashboardService } from '../../dashboard/dashboard.service';
import { DeliveryMethod } from '../models/delivery-method.model';
import { RestaurantDeliveryCompany } from '../models/restaurant-delivery-company.model';
import { RestaurantDeliverySettings } from '../models/restaurant-delivery-settings.model';

/**
 * The owner's delivery setup, needed to accept a delivery order:
 * GET /EMHome/getAllDeliveryMthods (method names) + GET /ClientsMenus/{restaurantId}
 * (`delivryMethod` and the linked `deliveryCompanies`). Loaded once and cached.
 */
@Injectable({
  providedIn: 'root',
})
export class RestaurantDeliveryService {
  private readonly http = inject(HttpClient);
  private readonly dashboard = inject(DashboardService);

  readonly deliveryMethods = signal<DeliveryMethod[]>([]);
  readonly settings = signal<RestaurantDeliverySettings | null>(null);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);

  /** Loads the delivery methods and the restaurant's delivery settings (skipped once loaded). */
  load(): void {
    if (this.isLoading() || (this.settings() && this.deliveryMethods().length)) return;
    this.isLoading.set(true);
    this.error.set(null);

    forkJoin({
      methods: this.getDeliveryMethods(),
      settings: this.dashboard.resolveRestaurantId().pipe(
        switchMap((id) => (id ? this.getRestaurantDelivery(id) : of(null))),
        catchError(() => of(null)),
      ),
    }).subscribe(({ methods, settings }) => {
      this.deliveryMethods.set(methods);
      this.settings.set(settings);
      if (!settings) this.error.set('تعذر تحميل طريقة التوصيل الخاصة بالمطعم');
      this.isLoading.set(false);
    });
  }

  /** GET /EMHome/getAllDeliveryMthods */
  getDeliveryMethods(): Observable<DeliveryMethod[]> {
    return this.http.get<any>(DASHBOARD_API_ENDPOINTS.deliveryMethods).pipe(
      map((res) => {
        const list = res?.data ?? res;
        return Array.isArray(list) ? (list as DeliveryMethod[]) : [];
      }),
      catchError(() => of([])),
    );
  }

  /** GET /ClientsMenus/{id} — only the delivery part is kept. */
  getRestaurantDelivery(restaurantId: number): Observable<RestaurantDeliverySettings | null> {
    return this.http.get<any>(`${DASHBOARD_API_ENDPOINTS.clientsMenus}/${restaurantId}`).pipe(
      map((res) => {
        const data = res?.data ?? res;
        if (!data) return null;
        const companies: any[] = Array.isArray(data.deliveryCompanies)
          ? data.deliveryCompanies
          : [];
        return {
          restaurantId: Number(data.id ?? restaurantId),
          deliveryMethodId: Number(data.delivryMethod ?? data.deliveryMethod) || 1,
          deliveryCompanies: companies
            .filter((c) => c?.isActive !== false && c?.deliveryCompanyId != null)
            .map((c): RestaurantDeliveryCompany => ({
              id: Number(c.id),
              deliveryCompanyId: Number(c.deliveryCompanyId),
              nameAr: c.nameAr || c.nameEn || 'شركة توصيل',
              nameEn: c.nameEn ?? '',
              logoUrl: this.resolveImageUrl(c.logoUrl),
              effectiveCommission: Number(c.effectiveCommission) || 0,
              isActive: c.isActive !== false,
            })),
        };
      }),
    );
  }

  /** Drops the cached settings (after the owner edits the restaurant's delivery setup). */
  reset(): void {
    this.settings.set(null);
    this.error.set(null);
  }

  private resolveImageUrl(url: string | null | undefined): string | null {
    if (!url) return null;
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return `${environment.filesUrl}${url.startsWith('/') ? url : `/${url}`}`;
  }
}
