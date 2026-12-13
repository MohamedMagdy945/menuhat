import { ProductAddition } from '../../menu-items/models/product-addition.model';
import { ProductDetailItem } from '../../menu-items/models/product-detail-item.model';

/** One product of GET /ClientsMenus/GetMostPopularProducts. */
export interface RestaurantPopularProduct {
  id: number;
  no: number;
  productName: string;
  menuId: number;
  serial: string;
  menuCategoryId: number;
  menuSubCategoryId: number;
  price: number;
  oldPrice: number;
  photoURL: string | null;
  description: string | null;
  haveMoreInfo: boolean;
  isOffer: boolean;
  discountPercentage: number;
  productAppearanceCount: number;
  isFavorite: boolean;
  /** Sizes; empty when the product has a single price. */
  details: ProductDetailItem[];
  additions?: ProductAddition[];
}
