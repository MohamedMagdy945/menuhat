/** One choice in the «خصم» size dropdown: a product size, or the product itself when it has none. */
export interface ProductOfferTarget {
  /** The size (detail) id, or the product id when the product has no sizes. */
  id: number;
  label: string;
  price: number;
  /** True for a size → UpdateMenuProductPriceOffer; false → AddMenuProductOffer. */
  isSize: boolean;
}
