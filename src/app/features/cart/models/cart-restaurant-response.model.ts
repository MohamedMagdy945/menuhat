import { CartProductResponse } from './cart-product-response.model';

/** One restaurant group of GET /CartMenus/GetCartsByUserId. */
export interface CartRestaurantResponse {
  menuId: number;
  serial: string;
  clientName: string;
  orderConditionId: number;
  orderConditions_Ar: string;
  orderConditions_En: string;
  isOpen: boolean;
  statusOpen: number;
  totalAmount: number;
  products: CartProductResponse[];
}
