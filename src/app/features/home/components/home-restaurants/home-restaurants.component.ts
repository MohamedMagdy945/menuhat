import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { RouterLink } from '@angular/router';
import { CarouselComponent } from '../../../../shared/components/carousel/carousel.component';
import { Restaurant } from '../../../restaurants/models/restaurant.model';
import { HomeRestaurantCardComponent } from '../home-restaurant-card/home-restaurant-card.component';

@Component({
  selector: 'app-home-restaurants',
  imports: [HomeRestaurantCardComponent, CarouselComponent, RouterLink],
  templateUrl: './home-restaurants.component.html',
  styleUrl: './home-restaurants.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeRestaurantsComponent {
  // Section title
  readonly title = input.required<string>();

  // Restaurants displayed inside the section
  readonly restaurants = input.required<Restaurant[]>();

  // Optional route for "عرض الكل" (without it the button does nothing, as before)
  readonly viewAllLink = input<string | null>(null);
}
