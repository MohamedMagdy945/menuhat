import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DeliveryCompanyOrder } from '../../../orders/models/delivery-company-order.model';

const MONEY = new Intl.NumberFormat('en', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const DAY = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' });
const TIME = new Intl.DateTimeFormat('ar-EG', { hour: '2-digit', minute: '2-digit' });

/**
 * One order of the driver: pick-up restaurant, customer, phones and the amounts to collect.
 * Pressing the card asks to mark it as delivered (`deliver`).
 */
@Component({
  selector: 'app-driver-order-card',
  templateUrl: './driver-order-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DriverOrderCardComponent {
  readonly order = input.required<DeliveryCompanyOrder>();

  /** The driver pressed the order (the page confirms, then POST /MenusOrders/Complete/{id}). */
  readonly deliver = output<void>();

  readonly dateLabel = computed(() => {
    const d = new Date(this.order().orderDate);
    return Number.isNaN(d.getTime()) ? '' : `${DAY.format(d)} - ${TIME.format(d)}`;
  });
  readonly total = computed(() => `${MONEY.format(this.order().orderTotal ?? 0)} ج.م`);
  /** Empty while the backend has no fee for the order (`deliveryService: null`). */
  readonly deliveryFee = computed(() => {
    const fee = this.order().deliveryService;
    return fee == null ? '' : `${MONEY.format(fee)} ج.م`;
  });
  /** Non-empty, distinct phone numbers. */
  readonly phones = computed(() => {
    const o = this.order();
    return [
      ...new Set([o.mobile, o.mobile2].map((p) => p?.trim()).filter((p): p is string => !!p)),
    ];
  });
  /** Google Maps links (only when the backend sends coordinates). */
  readonly restaurantMapUrl = computed(() => {
    const o = this.order();
    return this.mapUrl(o.clientMenuLatitude, o.clientMenuLongitude);
  });
  readonly customerMapUrl = computed(() => {
    const o = this.order();
    return this.mapUrl(o.latitude, o.longitude);
  });

  private mapUrl(lat: number | null, lng: number | null): string {
    return lat != null && lng != null ? `https://www.google.com/maps?q=${lat},${lng}` : '';
  }
}
