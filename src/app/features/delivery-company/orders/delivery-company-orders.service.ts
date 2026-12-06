import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../core/environments/environment';
import { DeliveryCompanyOrder } from './models/delivery-company-order.model';
import { DeliveryCompanyOrdersResponse } from './models/delivery-company-orders-response.model';

/** Orders of the signed-in delivery company (token from DeliveryCompany/login, sent by the interceptor). */
@Injectable({
  providedIn: 'root',
})
export class DeliveryCompanyOrdersService {
  private readonly _http = inject(HttpClient);

  getOrders(): Observable<{ itemsCount: number; items: DeliveryCompanyOrder[] }> {
    return this._http
      .get<DeliveryCompanyOrdersResponse>(`${environment.apiUrl}/DeliveryCompany/orders`)
      .pipe(
        map((res) => {
          const items = Array.isArray(res?.data?.items) ? res.data.items : [];
          return { itemsCount: res?.data?.itemsCount ?? items.length, items };
        }),
      );
  }
}
