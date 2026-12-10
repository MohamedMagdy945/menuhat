import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Restaurant } from '../../models/restaurant.model';
import { environment } from '../../../../core/environments/environment';
import { SubscribeToggleComponent } from '../../../subscriptions/components/subscribe-toggle/subscribe-toggle.component';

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
}
