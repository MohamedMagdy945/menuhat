/** Body of POST /MenuProductsOffers/AddMenuProductOffer/{restaurantSerial}. */
export interface AddMenuProductOfferRequest {
  productId: number;
  /** Discount percentage (1–99). */
  discount: number;
  /** ISO date-time (UTC). */
  fromTime: string;
  /** ISO date-time (UTC), after `fromTime`. */
  toTime: string;
}
