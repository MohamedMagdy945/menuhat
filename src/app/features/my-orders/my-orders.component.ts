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

@Component({
  selector: 'app-my-orders',
  imports: [
    CommonModule,
    OrderItemCardComponent,
    OrderDetailsComponent,
    OrderCardSkeletonComponent,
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

  readonly ordersList = signal<IOrder[]>([]);
  readonly isLoading = signal<boolean>(true);
  readonly activeStatus = signal<number>(0);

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

  getTabCount(status: number): number {
    const list = this.ordersList();
    if (status === 0) return list.length;
    return list.filter((o) => o.orderStatusId === status).length;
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

    // Fetch orders list
    this._ordersService.getMyOrders().subscribe({
      next: (orders) => {
        this.ordersList.set(orders);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  setStatusFilter(status: number): void {
    this.activeStatus.set(status);
  }

  onCancelOrder(orderId: number): void {
    console.log('Cancel order:', orderId);
  }

  onViewDetails(orderId: number): void {
    this.selectedOrderId.set(orderId);
  }

  closeDetails(): void {
    this.selectedOrderId.set(null);
  }
}
