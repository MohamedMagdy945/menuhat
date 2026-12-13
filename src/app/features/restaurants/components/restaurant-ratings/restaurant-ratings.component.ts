import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  OnInit,
  signal,
  untracked,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ResuaurantProfileService } from '../../services/resuaurant-profile.service';
import { RestaurantRating } from '../../models/restaurant-rating.model';
import { RatingSkeletonComponent } from '../../../../shared/skeleton/rating-skeleton/rating-skeleton.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-restaurant-ratings',
  standalone: true,
  imports: [CommonModule, DatePipe, RatingSkeletonComponent],
  templateUrl: './restaurant-ratings.component.html',
  styleUrl: './restaurant-ratings.component.css',
})
export class RestaurantRatingsComponent implements OnInit {
  readonly serial = input.required<string>();
  /** Bump to reload the list (e.g. after the customer adds a rating). */
  readonly refresh = input(0);

  readonly ratings = signal<RestaurantRating[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  private readonly restaurantProfileService = inject(ResuaurantProfileService);

  constructor() {
    // Reload when `refresh` changes after the first load (ngOnInit does the first one).
    let previous: number | undefined;
    effect(() => {
      const current = this.refresh();
      if (previous !== undefined && current !== previous) untracked(() => this.loadRatings());
      previous = current;
    });
  }

  ngOnInit(): void {
    this.loadRatings();
  }

  private loadRatings(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.restaurantProfileService.GetTopFiveRates(this.serial()).subscribe({
      next: (response) => {
        this.ratings.set(response.items || []);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Failed to load restaurant ratings:', error);
        this.errorMessage.set('تعذر تحميل التقييمات. يرجى المحاولة مرة أخرى.');
        this.isLoading.set(false);
      },
    });
  }
}
