import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DeliveryCompanyOrder } from '../../models/delivery-company-order.model';

const MONEY = new Intl.NumberFormat('en', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const DAY = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' });
const TIME = new Intl.DateTimeFormat('ar-EG', { hour: '2-digit', minute: '2-digit' });

/** One delivery order: restaurant, customer, phones, delivery fee and assigned driver. */
@Component({
  selector: 'app-delivery-order-card',
  templateUrl: './delivery-order-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryOrderCardComponent {
  readonly order = input.required<DeliveryCompanyOrder>();

  readonly dateLabel = computed(() => {
    const d = new Date(this.order().orderDate);
    return Number.isNaN(d.getTime()) ? '' : `${DAY.format(d)} - ${TIME.format(d)}`;
  });
  readonly total = computed(() => `${MONEY.format(this.order().orderTotal ?? 0)} ج.م`);
  readonly deliveryFee = computed(() => `${MONEY.format(this.order().deliveryService ?? 0)} ج.م`);
  /** Non-empty, distinct phone numbers. */
  readonly phones = computed(() => {
    const o = this.order();
    return [
      ...new Set([o.mobile, o.mobile2].map((p) => p?.trim()).filter((p): p is string => !!p)),
    ];
  });
}
