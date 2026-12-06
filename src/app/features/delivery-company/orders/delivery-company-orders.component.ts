import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DeliveryOrderCardComponent } from './components/delivery-order-card/delivery-order-card.component';
import { DeliveryCompanyOrdersService } from './delivery-company-orders.service';
import { DeliveryCompanyOrder } from './models/delivery-company-order.model';

/** `/delivery-company/orders` — the company's orders (GET /DeliveryCompany/orders). */
@Component({
  selector: 'app-delivery-company-orders',
  imports: [DeliveryOrderCardComponent],
  templateUrl: './delivery-company-orders.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryCompanyOrdersComponent {
  private readonly _orders = inject(DeliveryCompanyOrdersService);
  private readonly _destroyRef = inject(DestroyRef);

  readonly orders = signal<DeliveryCompanyOrder[]>([]);
  readonly itemsCount = signal(0);
  readonly isLoading = signal(true);
  readonly hasError = signal(false);

  constructor() {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.hasError.set(false);
    this._orders
      .getOrders()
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
}
