import { ProductAddition } from '../../menu-items/models/product-addition.model';
import { ProductDetailItem } from '../../menu-items/models/product-detail-item.model';

/** Product shown in the add-to-cart bottom sheet (`app-add-to-cart-sheet`). */
export interface AddToCartProduct {
  id: number;
  serial: string;
  name: string;
  /** Already resolved image URL (falls back to the default meal image when empty). */
  photoUrl: string;
  /** Base price, used when the product has no sizes. */
  price: number;
  /** Sizes; empty when the product has a single price. */
  sizes: ProductDetailItem[];
  /** Optional add-ons (multi-select); empty when none. */
  additions: ProductAddition[];
  /** Passed as router state to the product details page (instant render). */
  detailsState?: unknown;
}
