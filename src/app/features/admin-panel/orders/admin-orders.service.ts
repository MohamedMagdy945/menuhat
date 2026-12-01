import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../../core/constants/admin-api.constants';
import { AdminOrder } from '../restaurants/models/admin-order.model';
import { AdminOrdersResponse } from '../restaurants/models/admin-orders-response.model';
import { AdminOrdersFilter } from './models/admin-orders-filter.model';

/** Platform-admin orders (GET /Admin/GetAllOrders). */
@Injectable({
  providedIn: 'root',
})
export class AdminOrdersService {
  private readonly _http = inject(HttpClient);

  /** GET /Admin/GetAllOrders?SortField=id&MenuId|UserId — newest orders, one big page. */
  getOrders(filter: AdminOrdersFilter, pageSize = 200): Observable<AdminOrdersResponse> {
    let params = new HttpParams()
      .set('SortField', 'id')
      .set('SortDirection', 'desc')
      .set('PageNumber', 1)
      .set('PageSize', pageSize);
    if (filter.menuId) params = params.set('MenuId', filter.menuId);
    if (filter.userId) params = params.set('UserId', filter.userId);

    return this._http
      .get<{ items?: AdminOrder[]; itemsCount?: number }>(ADMIN_API_ENDPOINTS.allOrders, { params })
      .pipe(
        map((res) => ({
          items: Array.isArray(res?.items) ? res.items : [],
          itemsCount: res?.itemsCount ?? 0,
        })),
      );
  }
}
