/** One choice in the «خصم» size dropdown: a product size, or the product itself when it has none. */
export interface ProductOfferTarget {
  /** Sent as `productId`: the size (detail) id, or the product id. */
  id: number;
  label: string;
  price: number;
}
