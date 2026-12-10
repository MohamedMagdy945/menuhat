export interface OrderCardData {
  id: string | number;
  orderNumber: string;
  customerName: string;
  time: string;
  price: number;
  formattedPrice?: string;
  status: string;
  statusId?: number;
  statusLabel: string;
  statusColor: string;
  isPending?: boolean;
  phone?: string;
  createdAt?: string;
  /** 1 delivery, 2 in car, 3 takeaway, 4 dine in. */
  orderTypeId?: number | null;
  typeLabel?: string;
  typeIcon?: string;
  typeClass?: string;
  /** First product of the order, when the list endpoint returns it. */
  productName?: string;
  productNameEn?: string;
  productImage?: string;
}
