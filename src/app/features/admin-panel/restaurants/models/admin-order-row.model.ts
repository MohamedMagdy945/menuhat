import { AdminOrder } from './admin-order.model';
import { AdminOrderStatusFilter } from './admin-order-status-filter.model';

/** Display-ready order row on the restaurant orders tab. */
export interface AdminOrderRow {
  order: AdminOrder;
  number: string;
  customer: string;
  typeLabel: string;
  typeIcon: string;
  typeClass: string;
  status: AdminOrderStatusFilter | null;
  statusLabel: string;
  statusClass: string;
  date: Date | null;
  /** Extra lines for the expanded row (address, car, table, notes…). */
  details: { label: string; value: string }[];
}
