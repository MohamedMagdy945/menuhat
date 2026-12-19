import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { DELIVERY_API_ENDPOINTS } from '../../../core/constants/delivery-api.constants';
import { DeliveryApiResponse } from '../delivery/models/delivery-api-response.model';
import { DeliveryDriver } from '../delivery/models/delivery-driver.model';
import { DeliveryCompanyOrder } from './models/delivery-company-order.model';
import { DeliveryCompanyOrdersResponse } from './models/delivery-company-orders-response.model';

/** Orders of the signed-in delivery company (token from DeliveryCompany/login, sent by the interceptor). */
@Injectable({
  providedIn: 'root',
})
export class DeliveryCompanyOrdersService {
  private readonly _http = inject(HttpClient);

  getOrders(): Observable<{ itemsCount: number; items: DeliveryCompanyOrder[] }> {
    return this._http.get<DeliveryCompanyOrdersResponse>(DELIVERY_API_ENDPOINTS.orders).pipe(
      map((res) => {
        const items = Array.isArray(res?.data?.items) ? res.data.items : [];
        return { itemsCount: res?.data?.itemsCount ?? items.length, items };
      }),
    );
  }

  /** Active drivers that can take an order. Accepts `data` as an array or as `{ items }`. */
  getActiveDrivers(): Observable<DeliveryDriver[]> {
    return this._http
      .get<DeliveryApiResponse<DeliveryDriver[] | { items?: DeliveryDriver[] } | null>>(
        DELIVERY_API_ENDPOINTS.activeDrivers,
      )
      .pipe(
        map((res) => {
          const data = res?.data;
          const list = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
          return list.filter((d) => d && !d.isDeleted && d.isActive !== false);
        }),
      );
  }

  /** Assigns (or changes) the driver of an order; `deliveryService` is the delivery price (query param). */
  assignDriver(
    orderId: number,
    driverId: number,
    deliveryService: number | null,
  ): Observable<DeliveryApiResponse<unknown>> {
    let params = new HttpParams();
    if (deliveryService != null) params = params.set('deliveryService', deliveryService);
    return this._http.put<DeliveryApiResponse<unknown>>(
      `${DELIVERY_API_ENDPOINTS.orders}/${orderId}/assign-driver/${driverId}`,
      {},
      { params },
    );
  }
}
