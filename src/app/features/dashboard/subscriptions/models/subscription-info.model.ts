/** GET /LicensePricing/GetRequestInfo — the owner's subscription / free-trial status. */
export interface SubscriptionInfo {
  /** 0 = no subscription request yet. */
  statusId: number;
  statusName: string | null;
  isSubscriber: boolean;
  isFreeTrail: boolean;
  freeTrialDaysLeft: number;
  licenseTypeId: number;
  pricingId: number;
  licenseTypeName: string | null;
  price: number;
  subscribeDate: string | null;
  expireDate: string | null;
}
