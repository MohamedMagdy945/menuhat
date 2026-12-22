/** Subscription summary nested inside GET /Profile/menu (SubscriptionDto). */
export interface OwnerProfileSubscription {
  type: string | null;
  remainingDays: number | null;
  isActive: boolean;
}
