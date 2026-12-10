import { RestaurantDeliveryCompany } from './restaurant-delivery-company.model';

/** Delivery part of GET /ClientsMenus/{id} (`data`). */
export interface RestaurantDeliverySettings {
  restaurantId: number;
  /** 1 restaurant delivery, 2 delivery company, 3 both (API field `delivryMethod`). */
  deliveryMethodId: number;
  /** Active companies linked to the restaurant. */
  deliveryCompanies: RestaurantDeliveryCompany[];
}
