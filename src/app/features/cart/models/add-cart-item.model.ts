import { CartItemAddition } from './cart-item-addition.model';

/** One line of POST /CartMenus/AddItemsToCart (the whole cart is sent each time). */
export interface AddCartItem {
  /** Cart line id — the existing line's id, 0 for a new line. */
  id?: number;
  productId: number;
  productPriceId: number | null;
  quantity: number;
  serial: string;
  additions?: CartItemAddition[];
  /** Local only (toasts / UI); not sent — the backend prices the line. */
  price?: number;
}
