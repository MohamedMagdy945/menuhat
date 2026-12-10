/** Body of POST /LicensePricing/SubscriptionRequest. */
export interface SubscriptionRequest {
  licenseTypeId: number;
  /** The plan's `id` from GetServicePricing. */
  pricingId: number;
}
