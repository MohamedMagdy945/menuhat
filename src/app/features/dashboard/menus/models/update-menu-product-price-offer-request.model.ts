/** Body of PUT /MenuProductsOffers/UpdateMenuProductPriceOffer/{restaurantSerial}: a discount on one size. */
export interface UpdateMenuProductPriceOfferRequest {
  /** The product id. */
  productId: number;
  /** Discount percentage (1–99). */
  discount: number;
  /** ISO date-time (UTC). */
  fromTime: string;
  /** ISO date-time (UTC), after `fromTime`. */
  toTime: string;
  /** The size (`details[].id`) being discounted. */
  productPriceId: number;
}
