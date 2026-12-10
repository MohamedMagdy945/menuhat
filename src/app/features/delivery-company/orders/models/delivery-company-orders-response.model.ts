import { DeliveryCompanyOrder } from './delivery-company-order.model';

/** GET /DeliveryCompany/orders and GET /DeliveryCompany/driver/my-orders → `{ message, data: { itemsCount, items } }`. */
export interface DeliveryCompanyOrdersResponse {
  message: string;
  data: {
    itemsCount: number;
    items: DeliveryCompanyOrder[];
  } | null;
}
