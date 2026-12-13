import { ProductAddition } from '../../menu-items/models/product-addition.model';
import { ProductDetailItem } from '../../menu-items/models/product-detail-item.model';

export interface RestaurantMenuProduct {
  id: number;
  no: number;
  serial: string;
  productName: string;
  productName_En: string | null;
  menuCategoryId: number;
  menuSubCategoryId: number;
  price: number;
  oldPrice: number;
  photoURL: string | null;
  description: string | null;
  description_En: string | null;
  isHidden: boolean;
  isOffer: boolean;
  discountPercentage: number;
  isFavorite: boolean;
  /** Sizes; empty when the product has a single price. */
  details: ProductDetailItem[];
  /** Optional add-ons; their prices are added to the line price. */
  additions?: ProductAddition[];
}
