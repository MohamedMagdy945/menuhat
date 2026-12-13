import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { IOrder } from '../cart/models/i-order.model';
import { MyOrdersService } from './my-orders.service';
import { CommonDateService } from '../../core/common-data/common-date';
import { OrderItemCardComponent } from './components/order-item-card/order-item-card.component';
import { OrderDetailsComponent } from './components/order-details/order-details.component';
import { FilterTab } from './models/filter-tab.model';
import { OrderCardSkeletonComponent } from '../../shared/skeleton/order-card-skeleton/order-card-skeleton.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { ToastService } from '../../core/services/toast.service';
import { canCancelOrder } from './utils/order-status';

@Component({
  selector: 'app-my-orders',
  imports: [
    CommonModule,
    OrderItemCardComponent,
    OrderDetailsComponent,
    OrderCardSkeletonComponent,
    ConfirmModalComponent,
  ],
  templateUrl: './my-orders.component.html',
  styleUrl: './my-orders.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyOrdersComponent implements OnInit {
  /** Placeholder cards shown while orders load. */
  readonly skeletons = [1, 2, 3, 4, 5];

  private readonly _ordersService = inject(MyOrdersService);
  private readonly commonDataService = inject(CommonDateService);
  private readonly _toast = inject(ToastService);

  private readonly pageSize = 10;

  readonly ordersList = signal<IOrder[]>([]);
  /** First page loading (skeletons). */
  readonly isLoading = signal<boolean>(true);
  /** Next page loading ("عرض المزيد" spinner). */
  readonly isLoadingMore = signal<boolean>(false);
  readonly loadMoreError = signal<boolean>(false);
  readonly activeStatus = signal<number>(0);

  private readonly page = signal(0);
  private readonly totalPages = signal(1);
  /** All orders on the server (itemsCount), not just the loaded pages. */
  readonly totalCount = signal(0);
  readonly hasMore = computed(() => this.page() < this.totalPages());

  /** Order shown in the details sheet (null = closed). */
  private readonly selectedOrderId = signal<number | null>(null);
  readonly selectedOrder = computed<IOrder | null>(
    () => this.ordersList().find((o) => o.menuOrdersId === this.selectedOrderId()) ?? null,
  );

  /** Menu order statuses (same ids as the orders' orderStatusId). */
  readonly filterTabs = signal<FilterTab[]>([
    { label: 'الكل', value: 0 },
    { label: 'في انتظار القبول', value: 1 },
    { label: 'جاري التجهيز', value: 2 },
    { label: 'جاري التوصيل', value: 3 },
    { label: 'مكتمل', value: 4 },
    { label: 'مرفوض', value: 5 },
    { label: 'ملغي', value: 6 },
  ]);

  /**
   * "الكل" shows the server total. Per-status counts are only known once every page is
   * loaded (the endpoint has no per-status totals), so they are hidden (null) until then.
   */
  getTabCount(status: number): number | null {
    if (status === 0) return this.totalCount();
    if (this.hasMore()) return null;
    return this.ordersList().filter((o) => o.orderStatusId === status).length;
  }

  readonly filteredOrders = computed(() => {
    const status = this.activeStatus();
    let orders = this.ordersList();

    if (status !== 0) {
      orders = orders.filter((order) => order.orderStatusId === status);
    }

    return orders;
  });

  ngOnInit(): void {
    this.isLoading.set(true);

    // Status names from CommonData (FillMenuOrderStatusDropdown — the ids orders use)
    this.commonDataService.getMenuOrderStatuses().subscribe({
      next: (statuses) => {
        if (statuses && statuses.length > 0) {
          this.filterTabs.set([
            { label: 'الكل', value: 0 },
            ...statuses.map((s) => ({ label: s.name, value: s.id })),
          ]);
        }
      },
      error: () => {
        // Fallback to initial defaults
      },
    });

    this.loadPage(1);
  }

  loadMore(): void {
    if (this.isLoadingMore() || !this.hasMore()) return;
    this.loadPage(this.page() + 1);
  }

  /** Page 1 replaces the list; later pages are appended (newest first). */
  private loadPage(pageNumber: number): void {
    const first = pageNumber === 1;
    (first ? this.isLoading : this.isLoadingMore).set(true);
    this.loadMoreError.set(false);

    this._ordersService.getMyOrders(pageNumber, this.pageSize).subscribe({
      next: (res) => {
        if (first) {
          this.ordersList.set(res.result);
        } else {
          // Skip orders already shown (a new order can shift the pages while browsing).
          this.ordersList.update((list) => {
            const seen = new Set(list.map((o) => o.menuOrdersId));
            return [...list, ...res.result.filter((o) => !seen.has(o.menuOrdersId))];
          });
        }
        this.page.set(pageNumber);
        this.totalPages.set(res.result.length === 0 ? pageNumber : res.totalPages);
        this.totalCount.set(Math.max(res.itemsCount, this.ordersList().length));
        (first ? this.isLoading : this.isLoadingMore).set(false);
      },
      error: (err) => {
        console.error('Failed to load orders:', err);
        (first ? this.isLoading : this.isLoadingMore).set(false);
        if (!first) this.loadMoreError.set(true);
      },
    });
  }

  setStatusFilter(status: number): void {
    this.activeStatus.set(status);
  }

  // ---------- Cancel (إلغاء الطلب) → POST /MenusOrders/UndoOrder/{id} ----------

  /** Order waiting for the confirm dialog (null = dialog closed). */
  private readonly pendingCancelId = signal<number | null>(null);
  readonly pendingCancel = computed<IOrder | null>(
    () => this.ordersList().find((o) => o.menuOrdersId === this.pendingCancelId()) ?? null,
  );
  readonly isCancelling = signal(false);

  /** Asks for confirmation first (from the card or the details sheet). */
  onCancelOrder(orderId: number): void {
    const order = this.ordersList().find((o) => o.menuOrdersId === orderId);
    if (!order || !canCancelOrder(order.orderStatusId) || this.isCancelling()) return;
    this.pendingCancelId.set(orderId);
  }

  dismissCancel(): void {
    if (!this.isCancelling()) this.pendingCancelId.set(null);
  }

  confirmCancel(): void {
    const order = this.pendingCancel();
    if (!order || this.isCancelling()) return;
    const orderId = order.menuOrdersId;
    // UndoOrder takes the order serial (serialOrder; menuSerial carries the same value).
    const serial = (order.serialOrder || order.menuSerial || '').trim();
    if (!serial) {
      this.pendingCancelId.set(null);
      this._toast.error('تعذر إلغاء الطلب');
      return;
    }

    this.isCancelling.set(true);
    this._ordersService.undoOrder(serial).subscribe({
      next: () => {
        // Mark it cancelled in place (status 6) instead of reloading every loaded page.
        this.ordersList.update((list) =>
          list.map((o) =>
            o.menuOrdersId === orderId
              ? {
                  ...o,
                  orderStatusId: 6,
                  orderStatusName_Ar: 'ملغي',
                  orderStatusName_En: 'Cancelled',
                }
              : o,
          ),
        );
        this.isCancelling.set(false);
        this.pendingCancelId.set(null);
        this._toast.success('تم إلغاء الطلب');
      },
      error: (err) => {
        console.error('Failed to cancel order:', err);
        this.isCancelling.set(false);
        this.pendingCancelId.set(null);
        this._toast.error('تعذر إلغاء الطلب، ربما قبله المطعم بالفعل');
      },
    });
  }

  onViewDetails(orderId: number): void {
    this.selectedOrderId.set(orderId);
  }

  closeDetails(): void {
    this.selectedOrderId.set(null);
  }
}
