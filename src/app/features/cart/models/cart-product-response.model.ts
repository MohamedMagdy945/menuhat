import { CartLineAddition } from './cart-line-addition.model';

/** One cart line as GET /CartMenus/GetCartsByUserId returns it (inside a restaurant group). */
export interface CartProductResponse {
  cartProductId: number;
  productId: number;
  productName: string;
  isHidden: boolean | null;
  photoURL: string | null;
  description: string | null;
  productPriceId: number | null;
  /** Size title (e.g. "وسط"); null for single-price products. */
  title: string | null;
  quantity: number;
  /** Unit price without additions. */
  price: number;
  /** Line total, additions included. */
  total: number;
  isFavorite: boolean;
  additions: CartLineAddition[] | null;
}
