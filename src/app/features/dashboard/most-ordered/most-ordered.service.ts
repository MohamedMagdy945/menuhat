import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { DASHBOARD_API_ENDPOINTS } from '../../../core/constants/dashboard-api.constants';
import { ProductStatItem } from './models/product-stat-item.model';
import { ProductStatsParams } from './models/product-stats-params.model';
import { ProductStatsResponse } from './models/product-stats-response.model';

@Injectable({
  providedIn: 'root',
})
export class MostOrderedService {
  private readonly http = inject(HttpClient);

  readonly productStats = signal<ProductStatItem[]>([]);
  readonly productStatsResponse = signal<ProductStatsResponse | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  /**
   * GET /api/Reports/product-stats — the period is always sent (`DateFilter`, `None` = all time or
   * a custom `StartDate`/`EndDate` day). An empty result is shown as empty (no sample data).
   */
  getProductStats(paramsObj?: ProductStatsParams): Observable<ProductStatsResponse> {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    let params = new HttpParams()
      .set('SortField', paramsObj?.SortField || 'id')
      .set('DateFilter', paramsObj?.DateFilter || 'None');
    if (paramsObj?.PageNumber) params = params.set('PageNumber', paramsObj.PageNumber.toString());
    if (paramsObj?.PageSize) params = params.set('PageSize', paramsObj.PageSize.toString());
    if (paramsObj?.SearchValue) params = params.set('SearchValue', paramsObj.SearchValue);
    if (paramsObj?.StartDate) params = params.set('StartDate', paramsObj.StartDate);
    if (paramsObj?.EndDate) params = params.set('EndDate', paramsObj.EndDate);

    return this.http.get<any>(DASHBOARD_API_ENDPOINTS.ownerProductStats, { params }).pipe(
      map((res): ProductStatsResponse => {
        const raw = res?.result ?? res?.data ?? res;
        const itemsArray: any[] = Array.isArray(raw?.items)
          ? raw.items
          : Array.isArray(raw)
            ? raw
            : [];
        const maxCount = Math.max(1, ...itemsArray.map((it) => Number(it?.productCount) || 0));
        const items: ProductStatItem[] = itemsArray.map((it, idx) => {
          const count = Number(it.productCount ?? 0);
          return {
            rowNo: it.rowNo ?? idx + 1,
            id: it.id ?? idx + 1,
            name: it.name ?? '',
            name_En: it.name_En ?? null,
            productPriceId: it.productPriceId ?? null,
            title: it.title ?? null,
            title_En: it.title_En ?? null,
            menuId: it.menuId ?? 0,
            menuCategoryId: it.menuCategoryId ?? 0,
            menuCategoryName: it.menuCategoryName ?? '',
            menuCategoryName_En: it.menuCategoryName_En ?? null,
            menuSubCategoryId: it.menuSubCategoryId ?? 0,
            menuSubCategoryName: it.menuSubCategoryName ?? '',
            menuSubCategoryName_En: it.menuSubCategoryName_En ?? null,
            productCount: count,
            percentage: Math.round((count / maxCount) * 100),
          };
        });
        return {
          items,
          itemsCount: raw?.itemsCount ?? items.length,
          totalPages: raw?.totalPages ?? 1,
        };
      }),
      tap((data) => {
        this.productStats.set(data.items);
        this.productStatsResponse.set(data);
        this.isLoading.set(false);
      }),
      catchError((err) => {
        const empty: ProductStatsResponse = { items: [], itemsCount: 0, totalPages: 1 };
        this.productStats.set([]);
        this.productStatsResponse.set(empty);
        this.isLoading.set(false);
        this.errorMessage.set(err?.error?.message || 'تعذر تحميل إحصائيات الوجبات');
        return of(empty);
      }),
    );
  }
}
