import { AdminOrder } from './admin-order.model';

/** GET /Admin/GetAllOrders, normalized. */
export interface AdminOrdersResponse {
  items: AdminOrder[];
  itemsCount: number;
}
