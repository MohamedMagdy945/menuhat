import { ChangeDetectionStrategy, Component, inject, OnInit, Signal, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { LocationService } from '../../core/services/location.service';
import { Restaurant } from './models/restaurant.model';
import { LoadRestaurantsParams } from './models/load-restaurants-params.model';
import { RestaurantsService } from './services/restaurants.service';
import { RestaurantCardComponent } from './components/restaurant-card/restaurant-card.component';

type RestaurantsFilter = 'most-visited' | 'top-rated' | 'nearest' | 'trending';

interface RestaurantsSection {
  title: string;
  items: Signal<Restaurant[]>;
  hasMore: Signal<boolean>;
  isLoading: Signal<boolean>;
  load: (params: LoadRestaurantsParams) => void;
  /** GetNearest needs the customer's coordinates on every page. */
  needsLocation: boolean;
}

/** Full list behind a home section's "عرض الكل" (route data `filter`). */
@Component({
  imports: [RestaurantCardComponent],
  selector: 'app-restaurants',
  styleUrl: './restaurants.component.css',
  templateUrl: './restaurants.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RestaurantsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly restaurantsService = inject(RestaurantsService);
  private readonly locationService = inject(LocationService);

  private readonly section = this.resolveSection(
    this.route.snapshot.data['filter'] as RestaurantsFilter | undefined,
  );

  readonly title = this.section.title;
  readonly restaurants = this.section.items;
  readonly hasMore = this.section.hasMore;
  readonly isLoading = this.section.isLoading;
  /** Nearest only: no coordinates could be found, so nothing can be loaded. */
  readonly locationError = signal(false);

  private page = 1;
  private coords: { lat: number; lon: number } | null = null;

  async ngOnInit(): Promise<void> {
    // The home page may have loaded page 1 already: keep it and continue from there.
    const loaded = this.restaurants().length;
    if (loaded > 0) {
      this.page = Math.max(1, Math.ceil(loaded / 10));
      return;
    }
    await this.loadPage(1);
  }

  async loadMore(): Promise<void> {
    await this.loadPage(this.page + 1);
  }

  private async loadPage(pageNumber: number): Promise<void> {
    const params: LoadRestaurantsParams = { pageNumber, pageSize: 10, globalLoading: false };

    if (this.section.needsLocation) {
      const coords = await this.getCoords();
      if (!coords) {
        this.locationError.set(true);
        return;
      }
      params.extraParams = coords;
    }

    this.page = pageNumber;
    this.section.load(params);
  }

  /** Saved delivery location first, then the browser's position. */
  private async getCoords(): Promise<{ lat: number; lon: number } | null> {
    if (this.coords) return this.coords;

    const saved = this.locationService.currentLocation();
    if (saved?.lat != null && saved?.lng != null) {
      this.coords = { lat: saved.lat, lon: saved.lng };
      return this.coords;
    }

    try {
      const location = await this.locationService.getSmartLocation();
      if (location.lat != null && location.lng != null) {
        this.coords = { lat: location.lat, lon: location.lng };
      }
    } catch (error) {
      console.warn('Could not get location for nearest restaurants:', error);
    }
    return this.coords;
  }

  private resolveSection(filter: RestaurantsFilter | undefined): RestaurantsSection {
    const s = this.restaurantsService;

    if (filter === 'top-rated') {
      return {
        title: 'الأعلى تقييمًا',
        items: s.topRates,
        hasMore: s.topRatesHasNext,
        isLoading: s.isLoadingTopRates,
        load: (p) => s.loadTopRates(p),
        needsLocation: false,
      };
    }

    if (filter === 'trending') {
      return {
        title: 'رائج الآن',
        items: s.trends,
        hasMore: s.trendsHasNext,
        isLoading: s.isLoadingTrends,
        load: (p) => s.loadTrends(p),
        needsLocation: false,
      };
    }

    if (filter === 'nearest') {
      return {
        title: 'الأقرب إلى منطقتك',
        items: s.nearestRestaurants,
        hasMore: s.nearestRestaurantsHasNext,
        isLoading: s.isLoadingNearestRestaurants,
        load: (p) => s.loadNearestRestaurants(p),
        needsLocation: true,
      };
    }

    return {
      title: 'الأكثر زيارة',
      items: s.topVisits,
      hasMore: s.topVisitsHasNext,
      isLoading: s.isLoadingTopVisits,
      load: (p) => s.loadTopVisits(p),
      needsLocation: false,
    };
  }
}
