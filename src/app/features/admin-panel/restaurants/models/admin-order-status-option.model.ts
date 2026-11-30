import { AdminOrderStatusFilter } from './admin-order-status-filter.model';

/** One status chip on the restaurant orders tab. */
export interface AdminOrderStatusOption {
  id: AdminOrderStatusFilter;
  label: string;
}
