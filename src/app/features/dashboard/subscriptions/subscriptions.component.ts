import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal/confirm-modal.component';
import { SubscriptionAudience } from './models/subscription-audience.model';
import { SubscriptionPlan } from './models/subscription-plan.model';
import { SubscriptionPlanCard } from './models/subscription-plan-card.model';
import { SubscriptionsService } from './subscriptions.service';

/** Months covered by each license type (1 monthly, 2 quarterly, 3 half-yearly, 4 yearly). */
const PLAN_MONTHS: Record<number, number> = { 1: 1, 2: 3, 3: 6, 4: 12 };
const DATE = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });

/**
 * `/dashboard/subscriptions` (owner) and `/delivery-company/subscriptions` (route data
 * `subscriptionAudience: 'delivery'`) — the subscription status (free trial / pending request /
 * active plan) and the plans; choosing a plan sends the audience's subscription request.
 */
@Component({
  selector: 'app-subscriptions',
  imports: [DecimalPipe, ConfirmModalComponent],
  templateUrl: './subscriptions.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubscriptionsComponent {
  private readonly _subscriptions = inject(SubscriptionsService);
  private readonly _toast = inject(ToastService);

  /** Owner unless the route says `subscriptionAudience: 'delivery'`. */
  readonly audience: SubscriptionAudience =
    inject(ActivatedRoute).snapshot.data['subscriptionAudience'] === 'delivery'
      ? 'delivery'
      : 'owner';
  readonly subtitle =
    this.audience === 'delivery' ? 'اختر الباقة المناسبة لشركتك' : 'اختر الباقة المناسبة لمطعمك';

  readonly info = this._subscriptions.infoOf(this.audience);
  readonly plans = signal<SubscriptionPlan[]>([]);
  readonly isLoading = signal(true);
  readonly hasError = signal(false);

  /** Plan waiting for the request confirmation. */
  readonly selectedPlan = signal<SubscriptionPlanCard | null>(null);
  readonly isRequesting = signal(false);

  /** 'subscriber' | 'pending' (request sent, not active yet) | 'trial' | 'none'. */
  readonly state = computed(() => {
    const i = this.info();
    if (i?.isSubscriber) return 'subscriber';
    if (i && i.statusId > 0) return 'pending';
    if (i?.isFreeTrail) return 'trial';
    return 'none';
  });

  /** A request can be sent unless one is already waiting or the owner is subscribed. */
  readonly canRequest = computed(() => this.state() === 'trial' || this.state() === 'none');

  readonly subscribeDate = computed(() => this.formatDate(this.info()?.subscribeDate));
  readonly expireDate = computed(() => this.formatDate(this.info()?.expireDate));

  readonly cards = computed<SubscriptionPlanCard[]>(() => {
    const plans = this.plans();
    const monthly = plans.find((p) => p.licenseTypeId === 1)?.price ?? 0;
    const cards = plans.map((p) => {
      const months = PLAN_MONTHS[p.licenseTypeId] ?? 1;
      const full = monthly * months;
      const savingPercent = monthly && months > 1 ? Math.round((1 - p.price / full) * 100) : 0;
      return {
        ...p,
        months,
        monthlyPrice: Math.round(p.price / months),
        savingPercent: Math.max(0, savingPercent),
        isBest: false,
      };
    });
    const best = Math.max(0, ...cards.map((c) => c.savingPercent));
    return cards.map((c) => ({ ...c, isBest: best > 0 && c.savingPercent === best }));
  });

  readonly confirmMessage = computed(() => {
    const plan = this.selectedPlan();
    return plan
      ? `سيتم إرسال طلب الاشتراك في الباقة (${plan.licenseTypeName}) بقيمة ${plan.price.toLocaleString('en')} ج.م، وسيتم تفعيلها بعد مراجعة الإدارة.`
      : '';
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.hasError.set(false);
    forkJoin({
      plans: this._subscriptions.getPlans(),
      info: this._subscriptions.getInfo(this.audience),
    }).subscribe({
      next: ({ plans }) => {
        this.plans.set(plans);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load subscriptions:', err);
        this.hasError.set(true);
        this.isLoading.set(false);
      },
    });
  }

  isCurrentPlan(plan: SubscriptionPlanCard): boolean {
    const i = this.info();
    return !!i && this.state() !== 'trial' && this.state() !== 'none' && i.pricingId === plan.id;
  }

  choosePlan(plan: SubscriptionPlanCard): void {
    if (!this.canRequest() || this.isRequesting()) return;
    this.selectedPlan.set(plan);
  }

  cancelRequest(): void {
    if (!this.isRequesting()) this.selectedPlan.set(null);
  }

  confirmRequest(): void {
    const plan = this.selectedPlan();
    if (!plan || this.isRequesting()) return;
    this.isRequesting.set(true);
    this._subscriptions
      .requestSubscription({ licenseTypeId: plan.licenseTypeId, pricingId: plan.id }, this.audience)
      .subscribe({
        next: (res) => {
          this.isRequesting.set(false);
          this.selectedPlan.set(null);
          const message = typeof res?.message === 'string' && res.message ? res.message : '';
          this._toast.success(message || 'تم إرسال طلب الاشتراك بنجاح');
          this._subscriptions.getInfo(this.audience).subscribe({ error: () => {} });
        },
        error: (err) => {
          console.error('Subscription request failed:', err);
          this.isRequesting.set(false);
          const message = err?.error?.message;
          this._toast.error(
            typeof message === 'string' && message ? message : 'تعذر إرسال طلب الاشتراك',
          );
        },
      });
  }

  private formatDate(value: string | null | undefined): string {
    if (!value) return '';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? '' : DATE.format(d);
  }
}
