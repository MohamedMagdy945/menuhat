import { OrderItemDetail } from './order-item-detail.model';

/** One order from GET /MenusOrders/GetOrderDetails/{id}, mapped for the owner's details page. */
export interface OwnerOrderDetails {
  id: number | string;
  orderCode: string;
  statusId: number;
  statusLabel: string;
  statusVariant: 'warning' | 'success' | 'info' | 'danger' | 'default';
  /** Pill classes, same as the order card (OrdersService.resolveOrderStatus). */
  statusColor?: string;
  /** Relative order date ("منذ 5 دقائق" / full date). */
  dateTime: string;
  /** When the current status was set. */
  statusTime?: string;
  orderType: string;
  /** 1 delivery, 2 in car, 3 takeaway, 4 dine in. */
  orderTypeId?: number | null;
  typeIcon?: string;
  typeClass?: string;
  customerName: string;
  customerAddress: string;
  customerPhone: string;
  customerPhone2?: string;
  city?: string;
  government?: string;
  carType?: string;
  carColor?: string;
  carNo?: string;
  tableNumber?: string;
  hallNumber?: string;
  notes?: string;
  refuseReason?: string;
  totalPrice: number;
  currency: string;
  itemsCount: number;
  items: OrderItemDetail[];
}
