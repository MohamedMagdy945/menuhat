import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { DASHBOARD_API_ENDPOINTS } from '../../../core/constants/dashboard-api.constants';
import { environment } from '../../../core/environments/environment';
import { ReportParams } from './models/report-params.model';
import { ReportResponseDto } from './models/report-response-dto.model';
import { ReportView } from './models/report-view.model';
import { ReportDailyItem } from './models/report-daily-item.model';
import { DailyMenuOrderItem } from './models/daily-menu-order-item.model';
import { DailyMenuOrdersResponse } from './models/daily-menu-orders-response.model';
import { DailyMenuOrdersQuery } from './models/daily-menu-orders-query.model';
import { DailyOrderReportItem } from './models/daily-order-report-item.model';
const EMPTY_DAILY_MENU_ORDERS: DailyMenuOrdersResponse = {
  items: [],
  itemsCount: 0,
  totalPages: 0,
};

@Injectable({
  providedIn: 'root',
})
export class OwnerReportsService {
  private readonly http = inject(HttpClient);
  private readonly filesUrl = environment.filesUrl;

  readonly dailyReports = signal<DailyOrderReportItem[]>([]);
  readonly dailyMenuOrders = signal<DailyMenuOrdersResponse | null>(null);
  readonly menuOwnerReports = signal<ReportResponseDto | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  resolveImageUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const path = url.startsWith('/') ? url : `/${url}`;
    return `${this.filesUrl}${path}`;
  }

  // =========================================================================
  // 1. static String ownerDailyMenuOrders = '$baseUrl/Reports/DailyMenuOrders';
  // =========================================================================
  /** GET /Reports/DailyMenuOrders?SortField=id&PageNumber&PageSize[&DateFilter] */
  getDailyMenuOrders(query: DailyMenuOrdersQuery): Observable<DailyMenuOrdersResponse> {
    this.isLoading.set(true);
    let params = new HttpParams()
      .set('SortField', 'id')
      .set('PageNumber', query.pageNumber.toString())
      .set('PageSize', query.pageSize.toString());
    if (query.dateFilter !== 'None') params = params.set('DateFilter', query.dateFilter);

    return this.http.get<any>(DASHBOARD_API_ENDPOINTS.ownerDailyMenuOrders, { params }).pipe(
      map((res) => {
        const raw = res?.result ?? res?.data ?? res;
        if (raw && typeof raw === 'object') {
          const list: any[] = Array.isArray(raw.items) ? raw.items : Array.isArray(raw) ? raw : [];
          const items: DailyMenuOrderItem[] = list.map((it) => ({
            ...it,
            visitorsCount: it.visitorsCount ?? it.visitCount ?? it.visitorCount ?? null,
          }));
          return {
            items,
            itemsCount: raw.itemsCount ?? items.length,
            totalPages: raw.totalPages ?? 1,
          };
        }
        return EMPTY_DAILY_MENU_ORDERS;
      }),
      tap({
        next: (data) => {
          this.dailyMenuOrders.set(data);
          this.isLoading.set(false);
        },
        error: () => {
          this.dailyMenuOrders.set(EMPTY_DAILY_MENU_ORDERS);
          this.isLoading.set(false);
        },
      }),
      catchError(() => {
        this.dailyMenuOrders.set(EMPTY_DAILY_MENU_ORDERS);
        this.isLoading.set(false);
        return of(EMPTY_DAILY_MENU_ORDERS);
      }),
    );
  }

  // =========================================================================
  // 3. static String ownerMenuOwnerReports = '$baseUrl/Reports/MenuOwnerReports';
  // =========================================================================
  getMenuOwnerReports(paramsObj?: ReportParams): Observable<ReportResponseDto | null> {
    this.isLoading.set(true);
    let params = new HttpParams();
    if (paramsObj) {
      if (paramsObj.StartDay) params = params.set('StartDay', paramsObj.StartDay);
      if (paramsObj.EndDay) params = params.set('EndDay', paramsObj.EndDay);
      if (paramsObj.ReportType) params = params.set('ReportType', paramsObj.ReportType);
      if (paramsObj.GroupBy) params = params.set('GroupBy', paramsObj.GroupBy);
    }

    return this.http.get<any>(DASHBOARD_API_ENDPOINTS.ownerMenuOwnerReports, { params }).pipe(
      map((res) => {
        const raw = res?.result ?? res?.data ?? res;
        if (raw && typeof raw === 'object') {
          return {
            items: Array.isArray(raw.items) ? raw.items : Array.isArray(raw) ? raw : [],
            itemsCount: raw.itemsCount ?? (Array.isArray(raw) ? raw.length : 0),
            totalPages: raw.totalPages ?? 1,
          };
        }
        return null;
      }),
      tap({
        next: (dto) => {
          this.menuOwnerReports.set(dto);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        },
      }),
      catchError(() => {
        this.isLoading.set(false);
        return of(null);
      }),
    );
  }

  private formatReportDate(raw: string): string {
    if (/[\u0600-\u06FF]/.test(raw)) return raw;
    try {
      const d = new Date(raw);
      if (isNaN(d.getTime())) return raw;
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(d);
    } catch {
      return raw;
    }
  }
}
