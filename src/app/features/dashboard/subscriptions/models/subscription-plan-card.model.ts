import { SubscriptionPlan } from './subscription-plan.model';

/** A plan as shown on the subscriptions page. */
export interface SubscriptionPlanCard extends SubscriptionPlan {
  months: number;
  /** Price per month (rounded). */
  monthlyPrice: number;
  /** Saving vs paying the monthly plan for the same period, in percent (0 = none). */
  savingPercent: number;
  /** Best value (the largest saving). */
  isBest: boolean;
}
