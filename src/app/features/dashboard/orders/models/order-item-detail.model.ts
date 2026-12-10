import { OrderItemAddition } from './order-item-addition.model';

export interface OrderItemDetail {
  id: number | string;
  name: string;
  nameEn?: string;
  /** Size / price option title of the line, when the product has several prices. */
  size?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  image: string;
  /** Add-ons chosen with this product. */
  additions: OrderItemAddition[];
}
