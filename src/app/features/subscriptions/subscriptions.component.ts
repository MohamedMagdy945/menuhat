import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UserDataService } from '../../core/services/userData.service';
import { RestaurantCardComponent } from '../restaurants/components/restaurant-card/restaurant-card.component';
import { SubscriptionsService } from './subscriptions.service';

/** اشتراكاتي — restaurants the customer subscribed to (each card has the مشترك toggle). */
@Component({
  selector: 'app-customer-subscriptions',
  imports: [RestaurantCardComponent, RouterLink],
  templateUrl: './subscriptions.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerSubscriptionsComponent implements OnInit {
  private readonly _subscriptions = inject(SubscriptionsService);
  private readonly _userData = inject(UserDataService);

  readonly skeletons = [1, 2, 3, 4];
  readonly restaurants = this._subscriptions.subscriptions;
  readonly isLoading = this._subscriptions.isLoading;
  readonly error = this._subscriptions.error;
  readonly isSignedIn = !!this._userData.getToken();

  ngOnInit(): void {
    if (this.isSignedIn) this.load();
  }

  load(): void {
    this._subscriptions.load();
  }
}
