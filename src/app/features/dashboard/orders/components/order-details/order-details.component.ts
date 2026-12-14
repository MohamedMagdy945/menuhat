import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { OwnerOrderDetails } from '../../models/owner-order-details.model';

const DEFAULT_MEAL_IMAGE = '/images/default-meal.webp';

/**
 * Full details of one owner order: summary + products (main column),
 * customer, order-type extras, notes and totals (side column on lg).
 */
@Component({
  selector: 'app-order-details',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './order-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDetailsComponent {
  readonly order = input.required<OwnerOrderDetails>();
  readonly actionInProgress = input<boolean>(false);
  readonly onReceive = output<void>();
  readonly onCancel = output<void>();
  /** "تم الشحن" (status 2 only). */
  readonly onShip = output<void>();
  /** "مكتمل" (takeaway / dine-in, status 2 only) — POST /MenusOrders/Complete/{id}. */
  readonly onComplete = output<void>();
  readonly onPrint = output<void>();

  readonly isPending = computed(() => this.order().statusId === 1);
  /** Takeaway (3) and dine-in (4) have nothing to ship: at status 2 they are completed instead. */
  private readonly isCompletedInPlace = computed(() =>
    [3, 4].includes(this.order().orderTypeId ?? 0),
  );
  readonly canShip = computed(() => this.order().statusId === 2 && !this.isCompletedInPlace());
  readonly canComplete = computed(() => this.order().statusId === 2 && this.isCompletedInPlace());

  /** Sum of the product lines. */
  readonly subtotal = computed(() =>
    this.order().items.reduce((sum, item) => sum + item.totalPrice, 0),
  );

  /** Whatever the order total adds on top of the products (delivery, service…). */
  readonly extraFees = computed(() => Math.max(0, this.order().totalPrice - this.subtotal()));

  /** Car / table / hall info, shown only when the order has any. */
  readonly hasPlaceInfo = computed(() => {
    const o = this.order();
    return !!(o.carNo || o.carType || o.carColor || o.tableNumber || o.hallNumber);
  });

  readonly fullAddress = computed(() => {
    const o = this.order();
    return [o.government, o.city, o.customerAddress].filter(Boolean).join('، ');
  });

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith(DEFAULT_MEAL_IMAGE)) img.src = DEFAULT_MEAL_IMAGE;
  }
}
