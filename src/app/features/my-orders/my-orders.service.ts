import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../core/environments/environment';
import { PageData } from '../../shared/models/pagination/page-data.model';
import { IOrder } from '../cart/models/i-order.model';

/** The signed-in customer's orders (طلباتي). */
@Injectable({
  providedIn: 'root',
})
export class MyOrdersService {
  private readonly _http = inject(HttpClient);

  /**
   * GET /EMHome/GetMyOrders?SortField=id&SortDirection=desc&PageNumber&PageSize
   * → { items, itemsCount, totalPages } (newest first).
   */
  getMyOrders(pageNumber: number, pageSize: number): Observable<PageData<IOrder>> {
    const params = new HttpParams()
      .set('SortField', 'id')
      .set('SortDirection', 'desc')
      .set('PageNumber', pageNumber)
      .set('PageSize', pageSize);

    return this._http
      .get<{
        items?: IOrder[] | null;
        itemsCount?: number | null;
        totalPages?: number | null;
      } | null>(`${environment.apiUrl}/EMHome/GetMyOrders`, { params })
      .pipe(
        map((res) => {
          const items = Array.isArray(res?.items) ? res.items : [];
          return {
            result: items,
            itemsCount: Number(res?.itemsCount) || items.length,
            // Without totalPages, a full page means there may be more.
            totalPages:
              Number(res?.totalPages) || (items.length >= pageSize ? pageNumber + 1 : pageNumber),
          };
        }),
      );
  }

  /**
   * POST /MenusOrders/UndoOrder/{serialOrder} — the customer cancels a pending order.
   * Takes the order serial (`serialOrder`, e.g. "23413869"), NOT menuOrdersId.
   */
  undoOrder(serialOrder: string): Observable<unknown> {
    return this._http.post(
      `${environment.apiUrl}/MenusOrders/UndoOrder/${encodeURIComponent(serialOrder)}`,
      null,
    );
  }
}
