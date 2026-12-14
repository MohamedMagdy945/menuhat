import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  inject,
  OnInit,
  signal,
  computed,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { OrderCardComponent } from './components/order-card/order-card.component';
import { OrderDetailsComponent } from './components/order-details/order-details.component';
import { AcceptOrderModalComponent } from './components/accept-order-modal/accept-order-modal.component';
import { RejectOrderModalComponent } from './components/reject-order-modal/reject-order-modal.component';
import { OwnerOrderCardSkeletonComponent } from './components/order-card-skeleton/order-card-skeleton.component';
import { OrderCardData } from './models/order-card-data.model';
import { OrderFilter } from './models/order-filter.model';
import { OrdersQuery } from './models/orders-query.model';
import { OrdersService } from './services/orders.service';
import { RestaurantDeliveryService } from './services/restaurant-delivery.service';
import { ReceiveOrderRequest } from './models/receive-order-request.model';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal/confirm-modal.component';

const PAGE_SIZE = 16;
const SEARCH_DEBOUNCE_MS = 400;

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [
    CommonModule,
    OrderCardComponent,
    OrderDetailsComponent,
    AcceptOrderModalComponent,
    RejectOrderModalComponent,
    OwnerOrderCardSkeletonComponent,
    ConfirmModalComponent,
  ],
  templateUrl: './orders.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly ordersService = inject(OrdersService);
  private readonly toast = inject(ToastService);
  protected readonly delivery = inject(RestaurantDeliveryService);

  readonly isLoading = this.ordersService.isLoading;
  readonly isLoadingOrder = this.ordersService.isLoadingOrder;
  readonly actionInProgress = this.ordersService.actionInProgress;
  readonly currentOrder = this.ordersService.currentOrder;

  readonly activeOrderId = signal<string | number | null>(null);
  readonly currentPage = signal(1);
  readonly pageSize = PAGE_SIZE;
  /** Placeholder cards shown while orders load. */
  readonly skeletons = [1, 2, 3, 4, 5, 6];

  // Filters (sent to the server)
  /** What the user is typing; `searchQuery` follows it after a short pause. */
  readonly searchInput = signal<string>('');
  readonly searchQuery = signal<string>('');
  readonly selectedFilter = signal<OrderFilter>('all');
  readonly statuses = this.ordersService.statuses;
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  // Modals state
  readonly selectedOrderForAccept = signal<OrderCardData | null>(null);
  readonly selectedOrderForReject = signal<OrderCardData | null>(null);
  /** Order waiting for the "تم الشحن" confirmation. */
  readonly shipOrderId = signal<string | number | null>(null);
  readonly shipOrderLabel = computed(() => this.orderLabel(this.shipOrderId()));
  /** Takeaway / dine-in order waiting for the "مكتمل" confirmation. */
  readonly completeOrderId = signal<string | number | null>(null);
  readonly completeOrderLabel = computed(() => this.orderLabel(this.completeOrderId()));
  /** Delivery orders (type 1, or unknown type) need a delivery cost or company on accept. */
  readonly acceptIsDelivery = computed(() => {
    const typeId = this.selectedOrderForAccept()?.orderTypeId;
    return typeId ? typeId === 1 : true;
  });

  // Current page of orders (already filtered + paged by the server)
  readonly allOrders = this.ordersService.orders;
  readonly pagedOrders = this.allOrders;
  readonly totalCount = this.ordersService.totalCount;
  readonly totalPages = this.ordersService.totalPages;

  private readonly query = computed<OrdersQuery>(() => {
    const filter = this.selectedFilter();
    return {
      page: this.currentPage(),
      pageSize: this.pageSize,
      search: this.searchQuery(),
      status: typeof filter === 'number' ? filter : null,
      today: filter === 'today',
    };
  });

  readonly pages = computed<number[]>(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const delta = 2;
    const range: number[] = [];
    for (let i = Math.max(1, current - delta); i <= Math.min(total, current + delta); i++) {
      range.push(i);
    }
    return range;
  });

  constructor() {
    // Reload whenever page / search / filter changes; switchMap drops stale responses.
    toObservable(this.query)
      .pipe(
        switchMap((q) => this.ordersService.getAllOrders(q)),
        takeUntilDestroyed(),
      )
      .subscribe();
    this.destroyRef.onDestroy(() => this.clearSearchTimer());
  }

  ngOnInit(): void {
    // 1. Status filter chips (orders themselves load from the query stream above)
    this.ordersService.loadStatuses();

    // 2. Listen to route params: /dashboard/orders/:id
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const idParam = params.get('id');
      if (idParam) {
        this.activeOrderId.set(idParam);
        this.ordersService.getOrderDetails(idParam).subscribe();
      } else {
        this.activeOrderId.set(null);
      }
    });
  }

  setFilter(filter: OrderFilter): void {
    this.selectedFilter.set(filter);
    this.currentPage.set(1);
  }

  onSearch(query: string): void {
    this.searchInput.set(query);
    this.clearSearchTimer();
    if (!query.trim()) {
      this.applySearch('');
      return;
    }
    this.searchTimer = setTimeout(() => this.applySearch(query), SEARCH_DEBOUNCE_MS);
  }

  private applySearch(query: string): void {
    this.searchQuery.set(query.trim());
    this.currentPage.set(1);
  }

  private clearSearchTimer(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = null;
  }

  acceptOrder(orderId: string | number): void {
    const target =
      this.allOrders().find((o) => o.id.toString() === orderId.toString()) ??
      (this.currentOrder()
        ? {
            id: this.currentOrder()!.id,
            orderNumber: this.currentOrder()!.orderCode,
            customerName: this.currentOrder()!.customerName,
            time: this.currentOrder()!.dateTime,
            price: this.currentOrder()!.totalPrice,
            formattedPrice: this.currentOrder()!.totalPrice.toString(),
            status: this.currentOrder()!.statusLabel,
            statusLabel: this.currentOrder()!.statusLabel,
            statusColor: '',
            orderTypeId: this.currentOrder()!.orderTypeId,
          }
        : null);

    if (target) {
      this.delivery.load();
      this.selectedOrderForAccept.set(target);
    } else {
      this.ordersService.receiveOrder(orderId).subscribe();
    }
  }

  confirmAccept(request: ReceiveOrderRequest): void {
    const order = this.selectedOrderForAccept();
    if (!order || this.actionInProgress()) return;
    this.ordersService.receiveOrder(order.id, request).subscribe({
      next: () => {
        this.selectedOrderForAccept.set(null);
        this.toast.success('تم قبول الطلب');
      },
      error: (err) => {
        console.error('[Orders] Receive failed:', err);
        this.toast.error(err?.error?.message || 'تعذر قبول الطلب، حاول مرة أخرى');
      },
    });
  }

  closeAcceptModal(): void {
    this.selectedOrderForAccept.set(null);
  }

  rejectOrder(orderId: string | number): void {
    const target =
      this.allOrders().find((o) => o.id.toString() === orderId.toString()) ??
      (this.currentOrder()
        ? {
            id: this.currentOrder()!.id,
            orderNumber: this.currentOrder()!.orderCode,
            customerName: this.currentOrder()!.customerName,
            time: this.currentOrder()!.dateTime,
            price: this.currentOrder()!.totalPrice,
            formattedPrice: this.currentOrder()!.totalPrice.toString(),
            status: this.currentOrder()!.statusLabel,
            statusLabel: this.currentOrder()!.statusLabel,
            statusColor: '',
          }
        : null);

    if (target) {
      this.selectedOrderForReject.set(target);
    } else {
      this.ordersService.cancelOrder(orderId, 'تم الرفض بواسطة المطعم').subscribe({
        next: () => this.toast.success('تم رفض الطلب'),
        error: (err) => this.toast.error(err?.error?.message || 'تعذر رفض الطلب، حاول مرة أخرى'),
      });
    }
  }

  confirmReject(reason: string): void {
    const order = this.selectedOrderForReject();
    if (!order || this.actionInProgress()) return;
    this.ordersService.cancelOrder(order.id, reason).subscribe({
      next: () => {
        this.selectedOrderForReject.set(null);
        this.toast.success('تم رفض الطلب');
      },
      error: (err) => {
        console.error('[Orders] Cancel failed:', err);
        this.toast.error(err?.error?.message || 'تعذر رفض الطلب، حاول مرة أخرى');
      },
    });
  }

  askShip(orderId: string | number): void {
    if (!this.actionInProgress()) this.shipOrderId.set(orderId);
  }

  closeShip(): void {
    if (!this.actionInProgress()) this.shipOrderId.set(null);
  }

  confirmShip(): void {
    const id = this.shipOrderId();
    if (id === null || this.actionInProgress()) return;
    this.ordersService.shipOrder(id).subscribe({
      next: () => {
        this.shipOrderId.set(null);
        this.toast.success('تم شحن الطلب وهو الآن في الطريق');
      },
      error: (err) => {
        console.error('[Orders] Ship failed:', err);
        this.toast.error(err?.error?.message || 'تعذر تحديث حالة الطلب، حاول مرة أخرى');
      },
    });
  }

  askComplete(orderId: string | number): void {
    if (!this.actionInProgress()) this.completeOrderId.set(orderId);
  }

  closeComplete(): void {
    if (!this.actionInProgress()) this.completeOrderId.set(null);
  }

  confirmComplete(): void {
    const id = this.completeOrderId();
    if (id === null || this.actionInProgress()) return;
    this.ordersService.completeOrder(id).subscribe({
      next: () => {
        this.completeOrderId.set(null);
        this.toast.success('تم إكمال الطلب');
      },
      error: (err) => {
        console.error('[Orders] Complete failed:', err);
        this.toast.error(err?.error?.message || 'تعذر تحديث حالة الطلب، حاول مرة أخرى');
      },
    });
  }

  private orderLabel(id: string | number | null): string {
    if (id === null) return '';
    const card = this.allOrders().find((o) => o.id.toString() === id.toString());
    const code = card?.orderNumber ?? this.currentOrder()?.orderCode ?? '#' + id;
    return 'طلب ' + code;
  }

  closeRejectModal(): void {
    this.selectedOrderForReject.set(null);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  backToList(): void {
    this.activeOrderId.set(null);
    this.router.navigate(['/dashboard/orders']);
  }

  receiveCurrentOrder(): void {
    const current = this.currentOrder();
    if (!current) return;
    this.acceptOrder(current.id);
  }

  cancelCurrentOrder(): void {
    const current = this.currentOrder();
    if (!current) return;
    this.rejectOrder(current.id);
  }

  printOrder(): void {
    window.print();
  }
}
