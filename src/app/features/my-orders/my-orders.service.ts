import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../core/environments/environment';
import { IOrder } from '../cart/models/i-order.model';

/** The signed-in customer's orders (طلباتي). */
@Injectable({
  providedIn: 'root',
})
export class MyOrdersService {
  private readonly _http = inject(HttpClient);

  /** GET /EMHome/GetMyOrders?SortField=id → { items } */
  getMyOrders(): Observable<IOrder[]> {
    const params = new HttpParams().set('SortField', 'id');
    return this._http
      .get<{ items?: IOrder[] | null } | null>(`${environment.apiUrl}/EMHome/GetMyOrders`, {
        params,
      })
      .pipe(map((res) => (Array.isArray(res?.items) ? res.items : [])));
  }
}
