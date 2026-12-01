import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { SearchInputComponent } from '../../../../../shared/components/search-input/search-input.component';
import { AdminOrdersService } from '../../../orders/admin-orders.service';
import { AdminOrder } from '../../models/admin-order.model';
import { AdminOrderRow } from '../../models/admin-order-row.model';
import { AdminOrderStatusFilter } from '../../models/admin-order-status-filter.model';
import { AdminOrderStatusOption } from '../../models/admin-order-status-option.model';
import { RestaurantPageStore } from '../../restaurant-page.store';

const PAGE_SIZE = 15;
/** GetAllOrders has no status/date filters: load the newest orders once, filter here. */
const MAX_ORDERS = 200;

const TYPES: Record<number, { label: string; icon: string; classes: string }> = {
  1: { label: 'دليفري', icon: 'moped', classes: 'bg-orange-50 text-orange-600' },
  2: { label: 'داخل السيارة', icon: 'directions_car', classes: 'bg-slate-100 text-slate-700' },
  3: { label: 'تيك أواي', icon: 'shopping_bag', classes: 'bg-slate-100 text-slate-700' },
  4: { label: 'داخل المطعم', icon: 'restaurant', classes: 'bg-slate-100 text-slate-700' },
};

const STATUSES: Record<string, { label: string; classes: string }> = {
  1: { label: 'انتظار القبول', classes: 'bg-amber-50 text-amber-600 border-amber-200' },
  2: { label: 'جاري التجهيز', classes: 'bg-sky-50 text-sky-600 border-sky-200' },
  3: { label: 'تم التحضير', classes: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  4: { label: 'مكتمل', classes: 'bg-emerald-50 text-emerald-600 border-emerald-200' },
  5: { label: 'مرفوض', classes: 'bg-rose-50 text-rose-500 border-rose-200' },
  cancel: { label: 'ملغي', classes: 'bg-slate-100 text-slate-500 border-slate-200' },
};

/**
 * Admin orders list.
 * - "الطلبات" tab of the restaurant page (`…/edit/orders`): GET /Admin/GetAllOrders?MenuId
 *   (menu id from RestaurantPageStore).
 * - User details page: `[userId]` → GET /Admin/GetAllOrders?UserId.
 * Newest MAX_ORDERS are loaded once; search, status chips, date range and paging run in the
 * browser because the endpoint only filters by menu / user / search text.
 */
@Component({
  selector: 'app-restaurant-orders-section',
  imports: [DatePipe, DecimalPipe, SearchInputComponent],
  templateUrl: './restaurant-orders-section.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class RestaurantOrdersSectionComponent {
  private readonly _ordersService = inject(AdminOrdersService);
  /** Only provided inside the restaurant edit page. */
  private readonly _store = inject(RestaurantPageStore, { optional: true });

  /** When set, shows this customer's orders instead of the restaurant's. */
  readonly userId = input(0);
  readonly forUser = computed(() => this.userId() > 0);

  readonly statusOptions: AdminOrderStatusOption[] = [
    { id: 'all', label: 'الكل' },
    { id: 1, label: STATUSES[1].label },
    { id: 2, label: STATUSES[2].label },
    { id: 3, label: STATUSES[3].label },
    { id: 4, label: STATUSES[4].label },
    { id: 5, label: STATUSES[5].label },
    { id: 'cancel', label: STATUSES['cancel'].label },
  ];

  readonly orders = signal<AdminOrder[]>([]);
  /** Total orders of the restaurant on the server (may exceed what was loaded). */
  readonly totalCount = signal(0);
  readonly isLoading = signal(true);
  readonly error = signal(false);

  readonly search = signal('');
  readonly status = signal<AdminOrderStatusFilter>('all');
  /** yyyy-MM-dd from the date inputs ('' = open). */
  readonly fromDate = signal('');
  readonly toDate = signal('');
  readonly page = signal(1);
  /** Order id whose details row is open. */
  readonly expandedId = signal<number | null>(null);

  readonly rows = computed<AdminOrderRow[]>(() => this.orders().map((o) => toRow(o)));

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const status = this.status();
    const from = this.fromDate() ? new Date(`${this.fromDate()}T00:00:00`) : null;
    const to = this.toDate() ? new Date(`${this.toDate()}T23:59:59`) : null;
    return this.rows().filter((r) => {
      if (status !== 'all' && r.status !== status) return false;
      if (from && (!r.date || r.date < from)) return false;
      if (to && (!r.date || r.date > to)) return false;
      if (!q) return true;
      const o = r.order;
      return [r.number, o.serialOrder, o.fullName, o.clientName, o.mobile, o.mobile2, String(o.id)]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  });

  readonly totalPages = computed(() => Math.max(Math.ceil(this.filtered().length / PAGE_SIZE), 1));
  readonly pageRows = computed(() => {
    const start = (Math.min(this.page(), this.totalPages()) - 1) * PAGE_SIZE;
    return this.filtered().slice(start, start + PAGE_SIZE);
  });
  readonly pageItems = computed<number[]>(() => {
    const total = this.totalPages();
    const current = this.page();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages = [...new Set([1, total, current, current - 1, current + 1])]
      .filter((p) => p >= 1 && p <= total)
      .sort((a, b) => a - b);
    const result: number[] = [];
    pages.forEach((p, i) => {
      if (i > 0 && p - pages[i - 1] > 1) result.push(0);
      result.push(p);
    });
    return result;
  });

  readonly hasFilters = computed(
    () => !!this.search().trim() || this.status() !== 'all' || !!this.fromDate() || !!this.toDate(),
  );

  constructor() {
    // The restaurant may still be loading when the tab URL is opened directly.
    effect(() => {
      if (this.userId() > 0 || this._store?.ready()) untracked(() => this.load());
    });
  }

  load(): void {
    const filter = this.forUser()
      ? { userId: this.userId() }
      : { menuId: this._store?.menuId() ?? 0 };
    if (!filter.userId && !filter.menuId) return;

    this.isLoading.set(true);
    this.error.set(false);
    this._ordersService.getOrders(filter, MAX_ORDERS).subscribe({
      next: (res) => {
        this.orders.set(res.items);
        this.totalCount.set(res.itemsCount || res.items.length);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load restaurant orders:', err);
        this.isLoading.set(false);
        this.error.set(true);
      },
    });
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  setStatus(id: AdminOrderStatusFilter): void {
    this.status.set(id);
    this.page.set(1);
  }

  onDate(which: 'from' | 'to', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    (which === 'from' ? this.fromDate : this.toDate).set(value);
    this.page.set(1);
  }

  clearFilters(): void {
    this.search.set('');
    this.status.set('all');
    this.fromDate.set('');
    this.toDate.set('');
    this.page.set(1);
  }

  goToPage(page: number): void {
    this.page.set(Math.min(Math.max(page, 1), this.totalPages()));
    this.expandedId.set(null);
  }

  toggle(id: number): void {
    this.expandedId.update((current) => (current === id ? null : id));
  }

  statusCount(id: AdminOrderStatusFilter): number {
    return id === 'all' ? this.rows().length : this.rows().filter((r) => r.status === id).length;
  }
}

function toRow(o: AdminOrder): AdminOrderRow {
  const type = TYPES[o.orderTypeId ?? 0];
  const status: AdminOrderStatusFilter | null = o.isCancel
    ? 'cancel'
    : o.orderStatusId && o.orderStatusId >= 1 && o.orderStatusId <= 5
      ? (o.orderStatusId as AdminOrderStatusFilter)
      : null;
  const statusInfo = status ? STATUSES[String(status)] : null;
  const date = o.orderDate ? new Date(o.orderDate) : null;

  const details = [
    { label: 'الهاتف', value: [o.mobile, o.mobile2].filter(Boolean).join(' / ') },
    {
      label: 'العنوان',
      value: [o.government_Ar, o.city_Ar, o.address].filter(Boolean).join(' - '),
    },
    { label: 'السيارة', value: [o.carType, o.carColor, o.carNo].filter(Boolean).join(' · ') },
    {
      label: 'الطاولة',
      value: [o.hallNumber && `صالة ${o.hallNumber}`, o.tableNumber && `طاولة ${o.tableNumber}`]
        .filter(Boolean)
        .join(' · '),
    },
    { label: 'سبب الرفض', value: o.refuseReason?.trim() ?? '' },
    { label: 'ملاحظات', value: o.notes?.trim() ?? '' },
  ].filter((d) => !!d.value);

  return {
    order: o,
    number: o.serialOrder || `#${o.id}`,
    customer: o.fullName?.trim() || 'عميل',
    typeLabel: type?.label ?? 'غير محدد',
    typeIcon: type?.icon ?? 'help',
    typeClass: type?.classes ?? 'bg-slate-100 text-slate-500',
    status,
    statusLabel: statusInfo?.label ?? o.orderStatusName_Ar ?? 'غير محدد',
    statusClass: statusInfo?.classes ?? 'bg-slate-50 text-slate-500 border-slate-200',
    date: date && !isNaN(date.getTime()) ? date : null,
    details,
  };
}
