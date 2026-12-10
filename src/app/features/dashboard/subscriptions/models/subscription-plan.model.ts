/** One item of GET /LicensePricing/GetServicePricing. */
export interface SubscriptionPlan {
  /** Pricing id — sent as `pricingId`. */
  id: number;
  /** 1 monthly, 2 quarterly, 3 half-yearly, 4 yearly. */
  licenseTypeId: number;
  licenseTypeName: string;
  price: number;
}
