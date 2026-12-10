import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CountUpComponent } from '../../../shared/components/count-up/count-up.component';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal/confirm-modal.component';
import { ToastService } from '../../../core/services/toast.service';
import { apiErrorMessage } from '../delivery/delivery-driver.utils';
import { DeliveryCompanyOrder } from '../orders/models/delivery-company-order.model';
import { DriverOrderCardComponent } from './components/driver-order-card/driver-order-card.component';
import { DriverOrdersService } from './driver-orders.service';

/**
 * `/delivery-company/my-orders` — the driver's active orders (GET /DeliveryCompany/driver/my-orders).
 * Pressing an order asks to confirm it was delivered → POST /MenusOrders/Complete/{id}.
 */
@Component({
  selector: 'app-driver-my-orders',
  imports: [DriverOrderCardComponent, CountUpComponent, ConfirmModalComponent],
  templateUrl: './driver-my-orders.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DriverMyOrdersComponent {
  private readonly _orders = inject(DriverOrdersService);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _toast = inject(ToastService);

  readonly orders = signal<DeliveryCompanyOrder[]>([]);
  readonly itemsCount = signal(0);
  readonly isLoading = signal(true);
  readonly hasError = signal(false);

  /** Order waiting for the "delivered" confirmation. */
  readonly pendingDeliver = signal<DeliveryCompanyOrder | null>(null);
  readonly isDelivering = signal(false);

  constructor() {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.hasError.set(false);
    this._orders
      .getMyOrders()
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe({
        next: ({ itemsCount, items }) => {
          this.orders.set(items);
          this.itemsCount.set(itemsCount);
          this.isLoading.set(false);
        },
        error: () => {
          this.hasError.set(true);
          this.isLoading.set(false);
        },
      });
  }

  askDeliver(order: DeliveryCompanyOrder): void {
    if (this.isDelivering()) return;
    this.pendingDeliver.set(order);
  }

  cancelDeliver(): void {
    if (!this.isDelivering()) this.pendingDeliver.set(null);
  }

  confirmDeliver(): void {
    const order = this.pendingDeliver();
    if (!order || this.isDelivering()) return;
    this.isDelivering.set(true);
    this._orders.completeOrder(order.id).subscribe({
      next: () => {
        this.isDelivering.set(false);
        this.pendingDeliver.set(null);
        // Delivered orders are no longer active.
        this.orders.update((list) => list.filter((o) => o.id !== order.id));
        this.itemsCount.update((n) => Math.max(0, n - 1));
        this._toast.success('تم تسليم الطلب بنجاح');
      },
      error: (err) => {
        this.isDelivering.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر تأكيد توصيل الطلب'));
      },
    });
  }
}
