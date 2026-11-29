import { RestaurantPopularProduct } from './restaurant-popular-product.model';

/** GET /ClientsMenus/GetMostPopularProducts?serial= */
export interface RestaurantPopularProductsResponse {
  products: RestaurantPopularProduct[] | null;
}
