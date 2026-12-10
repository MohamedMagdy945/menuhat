import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastService } from '../../../../../core/services/toast.service';
import { FormSelectComponent } from '../../../../../shared/components/form-select/form-select.component';
import { LoadingButtonComponent } from '../../../../../shared/components/loading-button/loading-button.component';
import { FormSelectOption } from '../../../../../shared/models/form-select-option.model';
import { apiErrorMessage } from '../../../delivery/delivery-driver.utils';
import { DeliveryCompanyOrdersService } from '../../delivery-company-orders.service';
import { DeliveryCompanyOrder } from '../../models/delivery-company-order.model';
import { DeliveryDriverAssignment } from '../../models/delivery-driver-assignment.model';

const MONEY = new Intl.NumberFormat('en', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const DAY = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' });
const TIME = new Intl.DateTimeFormat('ar-EG', { hour: '2-digit', minute: '2-digit' });

/**
 * One delivery order: restaurant, customer, phones, delivery fee and assigned driver.
 * The driver toggle assigns / changes the driver (PUT orders/{orderId}/assign-driver/{driverId}).
 */
@Component({
  selector: 'app-delivery-order-card',
  imports: [ReactiveFormsModule, FormSelectComponent, LoadingButtonComponent],
  templateUrl: './delivery-order-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryOrderCardComponent {
  private readonly _orders = inject(DeliveryCompanyOrdersService);
  private readonly _toast = inject(ToastService);

  readonly order = input.required<DeliveryCompanyOrder>();
  /** Active drivers of the company. */
  readonly drivers = input<FormSelectOption[]>([]);
  readonly driversLoading = input(false);
  readonly driversError = input(false);

  readonly driverAssigned = output<DeliveryDriverAssignment>();
  readonly retryDrivers = output<void>();

  /** Briefly rings the card after a successful assignment (cleared when the animation ends). */
  readonly justAssigned = signal(false);

  readonly isPanelOpen = signal(false);
  readonly isSaving = signal(false);
  readonly driverControl = new FormControl<number | string | null>(null, Validators.required);

  readonly hasDriver = computed(() => {
    const o = this.order();
    return !!o.deliveymenofDeliveryCompany || !!o.nameAr;
  });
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

  togglePanel(): void {
    if (this.isSaving()) return;
    const open = !this.isPanelOpen();
    if (open) {
      // Preselect the current driver when he is still in the active list.
      const current = this.order().deliveymenofDeliveryCompany;
      const known = this.drivers().some((d) => d.value == current);
      this.driverControl.reset(current && known ? current : null);
    }
    this.isPanelOpen.set(open);
  }

  save(): void {
    if (this.isSaving()) return;
    const driverId = Number(this.driverControl.value);
    if (!driverId) {
      this.driverControl.markAsTouched();
      return;
    }
    const order = this.order();
    if (driverId === order.deliveymenofDeliveryCompany) {
      this.isPanelOpen.set(false);
      return;
    }

    const driverName = this.drivers().find((d) => d.value == driverId)?.label ?? '';
    const wasAssigned = this.hasDriver();
    this.isSaving.set(true);
    this._orders.assignDriver(order.id, driverId).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.isPanelOpen.set(false);
        this._toast.success(wasAssigned ? 'تم تغيير المندوب' : 'تم تعيين المندوب');
        this.justAssigned.set(true);
        this.driverAssigned.emit({ orderId: order.id, driverId, driverName });
      },
      error: (err) => {
        this.isSaving.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر تعيين المندوب'));
      },
    });
  }

  onCardAnimationEnd(event: AnimationEvent): void {
    if (event.animationName === 'm-highlight') this.justAssigned.set(false);
  }
}
