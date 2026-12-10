import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { DeliveryMethod } from '../../../orders/models/delivery-method.model';
import { RestaurantDeliveryService } from '../../../orders/services/restaurant-delivery.service';
import { DeliveryCompanyOption } from '../../models/delivery-company-option.model';
import { OwnerRestaurantService } from '../../services/owner-restaurant.service';

/** Fallback when GET /EMHome/getAllDeliveryMthods fails. */
const DEFAULT_DELIVERY_METHODS: DeliveryMethod[] = [
  { id: 1, name: 'Restaurant delivery', name_ar: 'دليفري خاص بالمطعم' },
  { id: 2, name: 'Delivery company', name_ar: 'شركة توصيل' },
  { id: 3, name: 'Restaurant delivery & Delivery company', name_ar: 'دليفري المطعم وشركة توصيل' },
];

/**
 * Delivery method (1 own delivery, 2 delivery company, 3 both) + linked delivery companies,
 * shared by the create and edit restaurant pages (ClientsMenusDTO `deliverymthod` /
 * `deliveryCompanyIds`). Loads the methods and GET /CommonData/GetAllDeliveryCompanies itself;
 * the page owns the values (two-way `methodId` / `companyIds`) and validation
 * (`restaurantDeliveryValid`).
 */
@Component({
  selector: 'app-restaurant-delivery-fields',
  templateUrl: './restaurant-delivery-fields.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block space-y-4' },
})
export class RestaurantDeliveryFieldsComponent implements OnInit {
  private readonly _delivery = inject(RestaurantDeliveryService);
  private readonly _restaurants = inject(OwnerRestaurantService);

  readonly methodId = model(1);
  readonly companyIds = model<number[]>([]);
  /** Show the "pick a company" error (after the page tried to submit). */
  readonly showErrors = input(false);

  readonly methods = signal<DeliveryMethod[]>(DEFAULT_DELIVERY_METHODS);
  readonly companies = signal<DeliveryCompanyOption[]>([]);

  readonly usesCompanies = computed(() => this.methodId() !== 1);
  readonly companiesError = computed(() =>
    this.showErrors() && this.usesCompanies() && !this.companyIds().length
      ? 'اختر شركة توصيل واحدة على الأقل'
      : null,
  );

  ngOnInit(): void {
    this._delivery.getDeliveryMethods().subscribe((list) => {
      if (list.length) this.methods.set(list);
    });
    this._restaurants.getDeliveryCompanies().subscribe((list) => this.companies.set(list));
  }

  isCompanySelected(id: number): boolean {
    return this.companyIds().includes(id);
  }

  toggleCompany(id: number): void {
    this.companyIds.update((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    );
  }
}

/** True when the delivery choice can be saved (companies are needed for methods 2 and 3). */
export function restaurantDeliveryValid(methodId: number, companyIds: number[]): boolean {
  return methodId === 1 || companyIds.length > 0;
}
