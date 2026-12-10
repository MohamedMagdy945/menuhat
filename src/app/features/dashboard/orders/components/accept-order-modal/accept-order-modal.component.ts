import { Component, computed, input, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { DeliveryMethod } from '../../models/delivery-method.model';
import { RestaurantDeliveryCompany } from '../../models/restaurant-delivery-company.model';
import { ReceiveOrderRequest } from '../../models/receive-order-request.model';
import { AcceptOrderChoice } from '../../models/accept-order-choice.model';

/** Fallback names when GET /EMHome/getAllDeliveryMthods hasn't answered. */
const METHOD_NAMES: Record<number, string> = {
  1: 'دليفري خاص بالمطعم',
  2: 'شركة توصيل',
  3: 'شركة توصيل & دليفري خاص بالمطعم',
};

/**
 * Confirms accepting an order. For a delivery order the owner sends either the cost of the
 * restaurant's own delivery or the delivery company that takes it, depending on the
 * restaurant's delivery method (1 own delivery, 2 company, 3 both → pick one).
 */
@Component({
  selector: 'app-accept-order-modal',
  standalone: true,
  templateUrl: './accept-order-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcceptOrderModalComponent {
  readonly orderNumber = input<string>('');
  readonly customerName = input<string>('');
  readonly isDelivery = input<boolean>(true);
  /** 1 restaurant delivery, 2 delivery company, 3 both. */
  readonly deliveryMethodId = input<number>(1);
  readonly deliveryMethods = input<DeliveryMethod[]>([]);
  readonly deliveryCompanies = input<RestaurantDeliveryCompany[]>([]);
  readonly loadingSettings = input<boolean>(false);
  readonly settingsError = input<string | null>(null);
  readonly submitting = input<boolean>(false);

  readonly close = output<void>();
  readonly confirm = output<ReceiveOrderRequest>();

  readonly deliveryFee = signal<string>('');
  readonly selectedCompanyId = signal<number | null>(null);
  /** Only used when the method is 3 (both). */
  readonly pickedChoice = signal<AcceptOrderChoice>('restaurant');
  readonly submitted = signal(false);

  readonly methodName = computed(() => {
    const id = this.deliveryMethodId();
    return this.deliveryMethods().find((m) => m.id === id)?.name_ar || METHOD_NAMES[id] || '';
  });

  readonly allowsChoice = computed(() => this.deliveryMethodId() === 3);

  readonly choice = computed<AcceptOrderChoice>(() => {
    const method = this.deliveryMethodId();
    if (method === 2) return 'company';
    if (method === 3) return this.pickedChoice();
    return 'restaurant';
  });

  readonly feeValue = computed<number | null>(() => {
    const raw = this.deliveryFee().trim();
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : null;
  });

  readonly feeError = computed(() =>
    this.submitted() && this.feeValue() === null ? 'من فضلك أدخل تكلفة التوصيل' : null,
  );

  readonly companyError = computed(() =>
    this.submitted() && this.selectedCompanyId() === null ? 'من فضلك اختر شركة التوصيل' : null,
  );

  setChoice(choice: AcceptOrderChoice): void {
    this.pickedChoice.set(choice);
    this.submitted.set(false);
  }

  onFeeChange(value: string): void {
    this.deliveryFee.set(value);
  }

  selectCompany(companyId: number): void {
    this.selectedCompanyId.set(companyId);
  }

  submit(): void {
    if (this.submitting() || this.loadingSettings()) return;
    if (!this.isDelivery()) {
      this.confirm.emit({});
      return;
    }

    this.submitted.set(true);
    if (this.choice() === 'restaurant') {
      const fee = this.feeValue();
      if (fee === null) return;
      this.confirm.emit({ deliveryService: fee });
      return;
    }

    const companyId = this.selectedCompanyId();
    if (companyId === null) return;
    this.confirm.emit({ deliveryCompanyId: companyId });
  }
}
