import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormSelectOption } from '../../../shared/models/form-select-option.model';
import { DeliveryOrderCardComponent } from './components/delivery-order-card/delivery-order-card.component';
import { CountUpComponent } from '../../../shared/components/count-up/count-up.component';
import { DeliveryCompanyOrdersService } from './delivery-company-orders.service';
import { DeliveryCompanyOrder } from './models/delivery-company-order.model';
import { DeliveryDriverAssignment } from './models/delivery-driver-assignment.model';

/**
 * `/delivery-company/orders` — the company's orders (GET /DeliveryCompany/orders) and the active
 * drivers (GET /DeliveryCompany/drivers/active) each card can assign.
 */
@Component({
  selector: 'app-delivery-company-orders',
  imports: [DeliveryOrderCardComponent, CountUpComponent],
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

  /** Active drivers as select options (shared by every card). */
  readonly drivers = signal<FormSelectOption[]>([]);
  readonly driversLoading = signal(true);
  readonly driversError = signal(false);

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
    this.loadDrivers();
  }

  loadDrivers(): void {
    this.driversLoading.set(true);
    this.driversError.set(false);
    this._orders
      .getActiveDrivers()
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe({
        next: (list) => {
          this.drivers.set(
            list.map((d) => ({ value: d.id, label: d.nameAr?.trim() || d.nameEn || `#${d.id}` })),
          );
          this.driversLoading.set(false);
        },
        error: () => {
          this.driversError.set(true);
          this.driversLoading.set(false);
        },
      });
  }

  /** Reflect a successful assignment on the card without reloading the list. */
  onDriverAssigned({
    orderId,
    driverId,
    driverName,
    deliveryService,
  }: DeliveryDriverAssignment): void {
    this.orders.update((list) =>
      list.map((o) =>
        o.id === orderId
          ? { ...o, deliveymenofDeliveryCompany: driverId, nameAr: driverName, deliveryService }
          : o,
      ),
    );
  }
}
