import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../core/environments/environment';
import { DeliveryCompanyOrder } from '../orders/models/delivery-company-order.model';
import { DeliveryCompanyOrdersResponse } from '../orders/models/delivery-company-orders-response.model';

/** Active orders of the signed-in delivery driver (driver token from DeliveryCompany/login). */
@Injectable({
  providedIn: 'root',
})
export class DriverOrdersService {
  private readonly _http = inject(HttpClient);
  private readonly _url = `${environment.apiUrl}/DeliveryCompany/driver/my-orders`;

  /**
   * POST /MenusOrders/Complete/{id} — the driver handed the order to the customer
   * (status 3 on the way → 4 completed). No body. The restaurant's "تم الشحن" is
   * POST /MenusOrders/Deliver/{id}, which the driver never calls.
   */
  completeOrder(orderId: number): Observable<unknown> {
    return this._http.post(`${environment.apiUrl}/MenusOrders/Complete/${orderId}`, null);
  }

  /** GET /DeliveryCompany/driver/my-orders */
  getMyOrders(): Observable<{ itemsCount: number; items: DeliveryCompanyOrder[] }> {
    return this._http.get<DeliveryCompanyOrdersResponse>(this._url).pipe(
      map((res) => {
        const items = Array.isArray(res?.data?.items) ? res.data.items : [];
        return { itemsCount: res?.data?.itemsCount ?? items.length, items };
      }),
    );
  }
}
