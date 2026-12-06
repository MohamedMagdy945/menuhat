import { DeliveryCompanyOrder } from './delivery-company-order.model';

/** GET /DeliveryCompany/orders → `{ message, data: { itemsCount, items } }`. */
export interface DeliveryCompanyOrdersResponse {
  message: string;
  data: {
    itemsCount: number;
    items: DeliveryCompanyOrder[];
  } | null;
}
