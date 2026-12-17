import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Restaurant } from '../../models/restaurant.model';
import { environment } from '../../../../core/environments/environment';
import { SubscribeToggleComponent } from '../../../subscriptions/components/subscribe-toggle/subscribe-toggle.component';
import { isRestaurantStatusOpen } from '../../../../shared/utils/restaurant-open-status';

@Component({
  imports: [RouterLink, SubscribeToggleComponent],
  selector: 'app-restaurant-card',
  styleUrl: './restaurant-card.component.css',
  templateUrl: './restaurant-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RestaurantCardComponent {
  readonly filesUrl = environment.filesUrl;
  readonly defaultImage = '/images/default-restaurant.webp';

  readonly restaurant = input.required<Restaurant>();
  readonly isOpen = computed(() => isRestaurantStatusOpen(this.restaurant()));
}
