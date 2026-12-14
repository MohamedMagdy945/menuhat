import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, of, switchMap, tap } from 'rxjs';
import { environment } from '../../../../core/environments/environment';
import { DASHBOARD_API_ENDPOINTS } from '../../../../core/constants/dashboard-api.constants';
import { OrderCardData } from '../models/order-card-data.model';
import { OwnerOrderDetails } from '../models/owner-order-details.model';
import { OrderItemDetail } from '../models/order-item-detail.model';
import { OrderItemAddition } from '../models/order-item-addition.model';
import { FILES_ORIGIN } from '../../../../core/constants/files.constants';
import { OrdersQuery } from '../models/orders-query.model';
import { ReceiveOrderRequest } from '../models/receive-order-request.model';
import { CancelOrderRequest } from '../models/cancel-order-request.model';
import { DropdownItem } from '../../../../core/models/dropdown-item.model';
import { CommonDateService } from '../../../../core/common-data/common-date';
import { UserDataService } from '../../../../core/services/userData.service';
import { formatRelativeDate } from '../../../../shared/utils/relative-date';
import { DashboardService } from '../../dashboard/dashboard.service';

/** Order types of the order list (`orderTypeId`), same as the admin orders table. */
const ORDER_TYPES: Record<number, { label: string; icon: string; classes: string }> = {
  1: { label: 'دليفري', icon: 'moped', classes: 'bg-orange-50 text-orange-600' },
  2: { label: 'داخل السيارة', icon: 'directions_car', classes: 'bg-slate-100 text-slate-700' },
  3: { label: 'تيك أواي', icon: 'shopping_bag', classes: 'bg-slate-100 text-slate-700' },
  4: { label: 'داخل المطعم', icon: 'restaurant', classes: 'bg-slate-100 text-slate-700' },
};

@Injectable({
  providedIn: 'root',
})
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly filesUrl = environment.filesUrl;
  private readonly commonData = inject(CommonDateService);
  private readonly userData = inject(UserDataService);
  /** Refreshed after accept / reject so the sidebar's new-orders badge stays right. */
  private readonly dashboard = inject(DashboardService);

  /** The owner's restaurant serial (path part of GetAllOrder{serial}), resolved once. */
  private serial: string | null = null;

  readonly orders = signal<OrderCardData[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  /** Server-side totals for the current filters. */
  readonly totalCount = signal(0);
  readonly totalPages = signal(1);
  /** Status filter options (GET /CommonData/FillMenuOrderStatusDropdown). */
  readonly statuses = signal<DropdownItem[]>([]);

  readonly currentOrder = signal<OwnerOrderDetails | null>(null);
  readonly isLoadingOrder = signal<boolean>(false);
  readonly actionInProgress = signal<boolean>(false);

  // =========================================================================
  // 1. GET /MenusOrders/GetAllOrder{serial} — server-side paging + filters
  // =========================================================================
  getAllOrders(query: OrdersQuery): Observable<OrderCardData[]> {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    return this.resolveSerial().pipe(
      switchMap((serial) => {
        if (!serial) return of({ items: [] as any[], total: 0, pages: 1 });

        let params = new HttpParams()
          .set('PageNumber', query.page)
          .set('PageSize', query.pageSize)
          .set('SortField', 'RowNo')
          .set('SortDirection', 'desc')
          .set('currentdate', query.today)
          .set('ExportAsExcel', false);
        if (query.search.trim()) params = params.set('SearchValue', query.search.trim());
        if (query.status !== null) params = params.set('orderstatus', query.status);

        return this.http
          .get<any>(`${DASHBOARD_API_ENDPOINTS.ownerAllOrders}${encodeURIComponent(serial)}`, {
            params,
          })
          .pipe(
            map((res) => {
              const body = res?.result ?? res?.data ?? res;
              const items: any[] = Array.isArray(body) ? body : (body?.items ?? []);
              const total =
                Number(body?.itemsCount ?? body?.totalCount ?? body?.count ?? items.length) || 0;
              const pages =
                Number(body?.totalPages) || Math.max(1, Math.ceil(total / query.pageSize));
              return { items, total, pages };
            }),
          );
      }),
      map(({ items, total, pages }) => {
        this.totalCount.set(total);
        this.totalPages.set(pages);
        return items.map((item, idx) => this.mapOrderCard(item, idx));
      }),
      tap((list) => {
        this.orders.set(list);
        this.isLoading.set(false);
      }),
      catchError((err) => {
        console.error('[OrdersService] Error loading orders:', err);
        this.errorMessage.set('فشل في تحميل الطلبات من السيرفر');
        this.orders.set([]);
        this.totalCount.set(0);
        this.totalPages.set(1);
        this.isLoading.set(false);
        return of([]);
      }),
    );
  }

  /** Loads the status filter options once. */
  loadStatuses(): void {
    if (this.statuses().length) return;
    this.commonData.getMenuOrderStatuses().subscribe({
      next: (list) => this.statuses.set(Array.isArray(list) ? list : []),
      error: () => this.statuses.set([]),
    });
  }

  /**
   * The restaurant serial isn't in the login data or /Profile/menu, but every order carries it
   * (`serial`), so it is taken from the session if present, otherwise from the owner's orders.
   */
  private resolveSerial(): Observable<string | null> {
    if (this.serial) return of(this.serial);
    const owner = this.userData.currentUser()?.businessOwner;
    const fromSession = owner?.serial ?? owner?.menuSerial ?? null;
    if (fromSession) {
      this.serial = String(fromSession);
      return of(this.serial);
    }
    return this.http.get<any>(DASHBOARD_API_ENDPOINTS.ownerMenusOrders).pipe(
      map((res) => {
        const raw = res?.result ?? res?.data ?? res;
        const list: any[] = Array.isArray(raw) ? raw : (raw?.items ?? raw?.details ?? []);
        for (const entry of list) {
          const candidate = entry?.serial ?? entry?.main?.serial ?? entry?.details?.[0]?.serial;
          if (candidate) {
            this.serial = String(candidate);
            break;
          }
        }
        return this.serial;
      }),
      catchError(() => of(null)),
    );
  }

  private mapOrderCard(item: any, idx: number): OrderCardData {
    const orderId = item.id ?? item.orderId ?? item.menuOrdersId ?? idx + 1;
    const rawName = (
      item.fullName ??
      item.userName ??
      item.customerName ??
      item.name ??
      'عميل'
    ).trim();
    const rawDate = item.orderDate ?? item.createdAt ?? item.time ?? item.date;
    const numPrice =
      [item.orderTotal, item.totalAmount, item.totalPrice, item.netTotal, item.total, item.price]
        .map(Number)
        .find((n) => n > 0) ?? 0;
    const statusId = Number(item.orderStatusId ?? item.statusId ?? 1);
    const rawStatusName = item.orderStatusName_Ar ?? item.orderStatusName ?? item.statusLabel ?? '';
    const statusInfo = this.resolveOrderStatus(statusId, rawStatusName);
    const orderTypeId = Number(item.orderTypeId ?? item.orderType) || null;
    const type = orderTypeId ? ORDER_TYPES[orderTypeId] : undefined;
    // The list may carry the order's products (`details`/`items`) or flat first-product fields.
    const lines: any[] = item.details ?? item.items ?? item.orderDetails ?? item.products ?? [];
    const first = Array.isArray(lines) && lines.length ? lines[0] : item;
    const productName = (first.productName ?? first.productName_Ar ?? first.itemName ?? '').trim();
    const productNameEn = (first.productName_En ?? first.productNameEn ?? '').trim();
    const productImage = this.resolveImageUrl(
      first.photoURL ?? first.productPhoto ?? first.productImage ?? first.image,
    );

    return {
      id: orderId,
      orderNumber: item.serialOrder ? String(item.serialOrder) : `#${orderId}`,
      customerName: rawName,
      time: this.formatOrderTime(rawDate),
      price: numPrice,
      formattedPrice: numPrice % 1 === 0 ? `${numPrice}.0` : numPrice.toString(),
      status: rawStatusName || 'Pending approval',
      statusId,
      statusLabel: statusInfo.label,
      statusColor: statusInfo.color,
      isPending: statusId === 1,
      phone: item.mobile ?? item.mobile2 ?? item.customerPhone ?? item.phone ?? '',
      createdAt: rawDate,
      orderTypeId,
      typeLabel: type?.label,
      typeIcon: type?.icon,
      typeClass: type?.classes,
      productName: productName || undefined,
      productNameEn: productNameEn || undefined,
      productImage: productImage || undefined,
    };
  }

  // =========================================================================
  // 2. GET /MenusOrders/GetOrderAndDetails/{id}
  // =========================================================================
  getOrderDetails(orderId: number | string): Observable<OwnerOrderDetails | null> {
    this.isLoadingOrder.set(true);
    this.errorMessage.set(null);
    this.currentOrder.set(null);

    const cleanId = orderId.toString().replace(/^#/, '').trim();
    const url = `${DASHBOARD_API_ENDPOINTS.ownerGetOrderAndDetails}/${cleanId}`;

    return this.http.get<any>(url).pipe(
      map((res) => {
        const raw = res?.result ?? res?.data ?? res?.value ?? res;
        return this.mapToOwnerOrder(raw, cleanId);
      }),
      tap({
        next: (order) => {
          this.currentOrder.set(order);
          this.isLoadingOrder.set(false);
        },
        error: (err) => {
          console.error('[OrdersService] Error loading details:', err);
          this.errorMessage.set('تعذر تحميل تفاصيل الطلب');
          this.currentOrder.set(null);
          this.isLoadingOrder.set(false);
        },
      }),
      catchError(() => {
        this.isLoadingOrder.set(false);
        return of(null);
      }),
    );
  }

  // =========================================================================
  // 3. POST /MenusOrders/Receive/{id}?DeliveryService=&deliveryCompanyId=
  // =========================================================================
  receiveOrder(orderId: number | string, request: ReceiveOrderRequest = {}): Observable<any> {
    this.actionInProgress.set(true);
    const cleanId = orderId.toString().replace(/^#/, '').trim();
    let params = new HttpParams();
    if (request.deliveryService != null) {
      params = params.set('DeliveryService', request.deliveryService);
    } else if (request.deliveryCompanyId != null) {
      params = params.set('deliveryCompanyId', request.deliveryCompanyId);
    }

    const url = `${DASHBOARD_API_ENDPOINTS.receiveOwnerOrder}/${encodeURIComponent(cleanId)}`;
    return this.http.post<any>(url, null, { params }).pipe(
      tap({
        next: () => {
          this.actionInProgress.set(false);
          this.dashboard.refreshDashboard();

          // 1. Update currentOrder if open
          this.currentOrder.update((curr) =>
            curr
              ? {
                  ...curr,
                  statusId: 2,
                  statusLabel: 'جاري التجهيز',
                  statusVariant: 'info',
                  statusColor: 'bg-sky-50 text-sky-600 border border-sky-200',
                }
              : curr,
          );

          // 2. Optimistically update list
          this.orders.update((list) =>
            list.map((o) =>
              o.id.toString() === cleanId
                ? {
                    ...o,
                    statusId: 2,
                    statusLabel: 'جاري التجهيز',
                    statusColor: 'bg-sky-50 text-sky-600 border border-sky-200',
                    isPending: false,
                  }
                : o,
            ),
          );
        },
        error: () => this.actionInProgress.set(false),
      }),
    );
  }

  // =========================================================================
  // 3b. POST /MenusOrders/Deliver/{id} — "تم الشحن": status 2 (preparing) → 3 (on the way)
  // =========================================================================
  shipOrder(orderId: number | string): Observable<unknown> {
    this.actionInProgress.set(true);
    const cleanId = orderId.toString().replace(/^#/, '').trim();
    const shipped = this.resolveOrderStatus(3);

    return this.http
      .post(`${DASHBOARD_API_ENDPOINTS.shipOwnerOrder}/${encodeURIComponent(cleanId)}`, null)
      .pipe(
        tap({
          next: () => {
            this.actionInProgress.set(false);
            this.currentOrder.update((curr) =>
              curr && curr.id.toString() === cleanId
                ? {
                    ...curr,
                    statusId: 3,
                    statusLabel: shipped.label,
                    statusVariant: 'info',
                    statusColor: shipped.color,
                  }
                : curr,
            );
            this.orders.update((list) =>
              list.map((o) =>
                o.id.toString() === cleanId
                  ? { ...o, statusId: 3, statusLabel: shipped.label, statusColor: shipped.color }
                  : o,
              ),
            );
          },
          error: () => this.actionInProgress.set(false),
        }),
      );
  }

  // =========================================================================
  // 3c. POST /MenusOrders/Complete/{id} — "مكتمل" for takeaway / dine-in: status 2 (preparing) → 4
  // =========================================================================
  completeOrder(orderId: number | string): Observable<unknown> {
    this.actionInProgress.set(true);
    const cleanId = orderId.toString().replace(/^#/, '').trim();
    const completed = this.resolveOrderStatus(4);

    return this.http
      .post(`${DASHBOARD_API_ENDPOINTS.completeOwnerOrder}/${encodeURIComponent(cleanId)}`, null)
      .pipe(
        tap({
          next: () => {
            this.actionInProgress.set(false);
            this.dashboard.refreshDashboard();
            this.currentOrder.update((curr) =>
              curr && curr.id.toString() === cleanId
                ? {
                    ...curr,
                    statusId: 4,
                    statusLabel: completed.label,
                    statusVariant: 'success',
                    statusColor: completed.color,
                  }
                : curr,
            );
            this.orders.update((list) =>
              list.map((o) =>
                o.id.toString() === cleanId
                  ? {
                      ...o,
                      statusId: 4,
                      statusLabel: completed.label,
                      statusColor: completed.color,
                    }
                  : o,
              ),
            );
          },
          error: () => this.actionInProgress.set(false),
        }),
      );
  }

  // =========================================================================
  // 4. POST /MenusOrders/Cancel/{id} { refuseReason } — reject a pending order
  // =========================================================================
  cancelOrder(orderId: number | string, reason = 'تم الرفض بواسطة المطعم'): Observable<any> {
    this.actionInProgress.set(true);
    const cleanId = orderId.toString().replace(/^#/, '').trim();
    const body: CancelOrderRequest = { refuseReason: reason.trim() || null };
    const url = `${DASHBOARD_API_ENDPOINTS.cancelOwnerOrder}/${encodeURIComponent(cleanId)}`;

    return this.http.post<any>(url, body).pipe(
      tap({
        next: () => {
          this.actionInProgress.set(false);
          this.dashboard.refreshDashboard();

          // 1. Update currentOrder if open
          this.currentOrder.update((curr) =>
            curr
              ? {
                  ...curr,
                  statusId: 5,
                  statusLabel: 'مرفوض',
                  statusVariant: 'danger',
                  statusColor: 'bg-rose-50 text-rose-500 border border-rose-100/70',
                  refuseReason: reason,
                }
              : curr,
          );

          // 2. Optimistically update list
          this.orders.update((list) =>
            list.map((o) =>
              o.id.toString() === cleanId
                ? {
                    ...o,
                    statusId: 5,
                    statusLabel: 'مرفوض',
                    statusColor: 'bg-rose-50 text-rose-500 border border-rose-100/70',
                    isPending: false,
                  }
                : o,
            ),
          );
        },
        error: () => this.actionInProgress.set(false),
      }),
    );
  }

  // =========================================================================
  // Helpers
  // =========================================================================
  /** http(s) as-is; /UploadedFiles and /DefaultImages from the file-server origin; others under filesUrl. */
  resolveImageUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const path = encodeURI(url.startsWith('/') ? url : `/${url}`);
    if (/^\/?(UploadedFiles|DefaultImages)\//i.test(url)) return `${FILES_ORIGIN}${path}`;
    return `${this.filesUrl}${path}`;
  }

  formatOrderTime(raw: string | undefined): string {
    return formatRelativeDate(raw);
  }

  resolveOrderStatus(statusId?: number, statusName?: string): { label: string; color: string } {
    const nameLower = (statusName || '').toLowerCase().trim();

    // 1. Pending approval ("قيد الانتظار" with green badge)
    if (statusId === 1 || nameLower.includes('pending') || nameLower.includes('انتظار')) {
      return {
        label: 'انتظار القبول',
        color: 'bg-amber-50 text-amber-600 border border-amber-200',
      };
    }

    // 3. On the road ("تم التجهيز وجارى التوصيل" → "في الطريق" with blue badge)
    if (
      statusId === 3 ||
      nameLower.includes('road') ||
      nameLower.includes('way') ||
      nameLower.includes('طريق') ||
      nameLower.includes('توصيل')
    ) {
      return {
        label: 'في الطريق',
        color: 'bg-cyan-50 text-cyan-700 border border-cyan-200',
      };
    }

    // 2. Approved and being prepared ("جاري التجهيز" with amber badge)
    if (
      statusId === 2 ||
      nameLower.includes('approved') ||
      nameLower.includes('preparing') ||
      nameLower.includes('تجهيز') ||
      nameLower.includes('تحضير')
    ) {
      return {
        label: 'جاري التجهيز',
        color: 'bg-sky-50 text-sky-600 border border-sky-200',
      };
    }

    // 6. Cancelled by the customer ("ملغي")
    if (statusId === 6) {
      return {
        label: 'ملغي',
        color: 'bg-slate-100 text-slate-500 border border-slate-200',
      };
    }

    // 5. Rejected ("مرفوض" with rose badge)
    if (
      statusId === 5 ||
      nameLower.includes('reject') ||
      nameLower.includes('مرفوض') ||
      nameLower.includes('ملغي')
    ) {
      return {
        label: 'مرفوض',
        color: 'bg-rose-50 text-rose-500 border border-rose-100/70',
      };
    }

    // 4: Completed ("مكتمل" with emerald badge)
    if (
      statusId === 4 ||
      nameLower.includes('completed') ||
      nameLower.includes('delivered') ||
      nameLower.includes('مكتمل')
    ) {
      return {
        label: 'مكتمل',
        color: 'bg-emerald-50 text-emerald-600 border border-emerald-100/70',
      };
    }

    return {
      label: statusName || 'قيد الانتظار',
      color: 'bg-emerald-50 text-emerald-600 border border-emerald-100/70',
    };
  }

  private mapToOwnerOrder(raw: any, fallbackId: number | string): OwnerOrderDetails {
    const data = Array.isArray(raw) ? (raw[0] ?? {}) : (raw ?? {});
    const main = data.main ?? data.order ?? data;
    const text = (value: unknown): string => (value == null ? '' : String(value).trim());

    const orderId = main.id ?? main.orderId ?? main.menuOrdersId ?? fallbackId;
    const serial = text(main.serialOrder ?? main.serial ?? main.orderCode) || String(orderId);
    const statusId = Number(main.orderStatusId ?? main.statusId ?? 1);
    const status = this.resolveOrderStatus(
      statusId,
      main.orderStatusName_Ar ?? main.orderStatusName,
    );
    const statusVariant: OwnerOrderDetails['statusVariant'] =
      statusId === 1 ? 'warning' : statusId === 2 ? 'info' : statusId === 5 ? 'danger' : 'success';

    const orderTypeId = Number(main.orderTypeId ?? main.orderType) || null;
    const type = orderTypeId ? ORDER_TYPES[orderTypeId] : undefined;

    const rawDetails: any[] =
      data.details ?? data.items ?? data.menuOrderDetails ?? main.details ?? main.items ?? [];
    const items: OrderItemDetail[] = rawDetails.map((det: any, idx: number) => {
      const product = det.menuProducts?.[0] ?? det.product ?? det.menuProduct ?? {};
      const quantity = Number(det.quantity ?? det.count ?? 1);
      const unitPrice = Number(det.price ?? det.unitPrice ?? product.price ?? 0);
      return {
        id: det.id ?? idx + 1,
        name: text(product.name ?? det.productName ?? det.name) || `صنف #${idx + 1}`,
        nameEn: text(product.name_En ?? det.productName_En ?? det.name_En) || undefined,
        size: text(det.title ?? det.priceTitle) || undefined,
        description: text(product.description ?? det.description),
        quantity,
        unitPrice,
        totalPrice: Number(det.total ?? det.totalPrice ?? unitPrice * quantity),
        image: this.resolveImageUrl(product.photoURL ?? product.image ?? det.photoURL ?? det.image),
        additions: (Array.isArray(det.additions) ? det.additions : []).map(
          (add: any, addIdx: number): OrderItemAddition => ({
            id: add.id ?? add.additionId ?? addIdx + 1,
            name: text(add.name ?? add.additionName ?? add.name_Ar) || 'إضافة',
            nameEn: text(add.name_En) || undefined,
            quantity: Number(add.quantity) || 1,
            price: Number(add.price ?? add.total) || 0,
          }),
        ),
      };
    });

    const linesTotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
    const rawDate = main.orderDate ?? main.createdAt;

    return {
      id: orderId,
      orderCode: serial.startsWith('#') ? serial : `#${serial}`,
      statusId,
      statusLabel: status.label,
      statusVariant,
      statusColor: status.color,
      dateTime: rawDate ? this.formatOrderTime(rawDate) : '',
      statusTime: main.currentStatusTime ? this.formatOrderTime(main.currentStatusTime) : undefined,
      orderType: type?.label ?? '',
      orderTypeId,
      typeIcon: type?.icon,
      typeClass: type?.classes,
      customerName: text(main.fullName ?? main.userName ?? main.customerName) || 'عميل',
      customerAddress: text(main.address ?? main.customerAddress),
      customerPhone: text(main.mobile ?? main.phone ?? main.customerPhone),
      customerPhone2: text(main.mobile2) || undefined,
      city: text(main.city_Ar ?? main.cityName) || undefined,
      government: text(main.government_Ar ?? main.governmentName) || undefined,
      carType: text(main.carType) || undefined,
      carColor: text(main.carColor) || undefined,
      carNo: text(main.carNo) || undefined,
      tableNumber: text(main.tableNumber) || undefined,
      hallNumber: text(main.hallNumber) || undefined,
      notes: text(main.notes) || undefined,
      refuseReason: text(main.refuseReason) || undefined,
      totalPrice: Number(main.orderTotal ?? main.totalPrice ?? main.total) || linesTotal,
      currency: 'ج.م',
      itemsCount: items.reduce((sum, item) => sum + item.quantity, 0),
      items,
    };
  }
}
