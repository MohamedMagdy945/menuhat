import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { ToastService } from '../../../../core/services/toast.service';
import { UserDataService } from '../../../../core/services/userData.service';
import { Restaurant } from '../../../restaurants/models/restaurant.model';
import { SubscriptionsService } from '../../subscriptions.service';

/**
 * اشترك / مشترك pill for restaurant cards (replaces the old favorite heart).
 * Place it absolutely inside the card; it is a button outside the card link.
 */
@Component({
  selector: 'app-subscribe-toggle',
  templateUrl: './subscribe-toggle.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubscribeToggleComponent implements OnInit {
  private readonly _subscriptions = inject(SubscriptionsService);
  private readonly _toast = inject(ToastService);
  private readonly _userData = inject(UserDataService);
  private readonly _router = inject(Router);

  readonly restaurant = input.required<Restaurant>();

  readonly isSubscribed = computed(() =>
    this._subscriptions.subscribedIds().has(this.restaurant().id),
  );
  readonly isBusy = signal(false);

  ngOnInit(): void {
    // One request per session, shared by every card.
    this._subscriptions.ensureLoaded();
  }

  toggle(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.isBusy()) return;
    if (!this._userData.getToken()) {
      this._router.navigate(['/login']);
      return;
    }

    const restaurant = this.restaurant();
    const wasSubscribed = this.isSubscribed();
    this.isBusy.set(true);
    const request = wasSubscribed
      ? this._subscriptions.unsubscribe(restaurant.id)
      : this._subscriptions.subscribe(restaurant.id, restaurant);

    request.subscribe({
      next: () => {
        this.isBusy.set(false);
        this._toast.success(
          wasSubscribed
            ? `تم إلغاء الاشتراك في ${restaurant.clientName}`
            : `تم الاشتراك في ${restaurant.clientName}`,
        );
      },
      error: (err) => {
        console.error('Subscription toggle failed:', err);
        this.isBusy.set(false);
        this._toast.error(wasSubscribed ? 'تعذر إلغاء الاشتراك' : 'تعذر الاشتراك في المطعم');
      },
    });
  }
}
