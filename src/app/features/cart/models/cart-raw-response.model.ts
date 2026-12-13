import { CartRestaurantResponse } from './cart-restaurant-response.model';

/** Raw GET /CartMenus/GetCartsByUserId body: lines grouped by restaurant. */
export interface CartRawResponse {
  result: CartRestaurantResponse[];
  totalCount: number;
  totalPrice: number;
}
