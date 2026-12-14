import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { environment } from '../../../../core/environments/environment';
import { Restaurant } from '../../../restaurants/models/restaurant.model';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { SubscribeToggleComponent } from '../../../subscriptions/components/subscribe-toggle/subscribe-toggle.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DecimalPipe, SubscribeToggleComponent],
  selector: 'app-home-restaurant-card',
  styleUrl: './home-restaurant-card.component.css',
  templateUrl: './home-restaurant-card.component.html',
})
export class HomeRestaurantCardComponent {
  readonly restaurant = input.required<Restaurant>();
  readonly filesUrl = environment.filesUrl;
  Math: any;
}
