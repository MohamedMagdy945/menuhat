import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnDestroy,
  OnInit,
  Signal,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { LocationService } from '../../core/services/location.service';
import { CommonDateService } from '../../core/common-data/common-date';
import { DropdownItem } from '../../core/models/dropdown-item.model';
import { FormSelectComponent } from '../../shared/components/form-select/form-select.component';
import { FormSelectOption } from '../../shared/models/form-select-option.model';
import { Restaurant } from './models/restaurant.model';
import { LoadRestaurantsParams } from './models/load-restaurants-params.model';
import { RestaurantsService } from './services/restaurants.service';
import { RestaurantCardComponent } from './components/restaurant-card/restaurant-card.component';

type RestaurantsFilter = 'most-visited' | 'top-rated' | 'nearest' | 'trending' | 'my-city';

interface RestaurantsSection {
  title: string;
  items: Signal<Restaurant[]>;
  hasMore: Signal<boolean>;
  isLoading: Signal<boolean>;
  load: (params: LoadRestaurantsParams) => void;
  /** GetNearest needs the customer's coordinates on every page. */
  needsLocation: boolean;
  /** Send the saved coordinates when there are some, but load without them otherwise. */
  sendSavedLocation?: boolean;
  /** Show the المحافظة / المدينة filters (sent as GovernmentId / CityId). */
  govCityFilters?: boolean;
  /** Called when leaving a filtered list, so the home section reloads unfiltered. */
  reset?: () => void;
}

/** Full list behind a home section's "عرض الكل" (route data `filter`). */
@Component({
  imports: [RestaurantCardComponent, FormsModule, FormSelectComponent],
  selector: 'app-restaurants',
  styleUrl: './restaurants.component.css',
  templateUrl: './restaurants.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RestaurantsComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly restaurantsService = inject(RestaurantsService);
  private readonly locationService = inject(LocationService);
  private readonly _commonData = inject(CommonDateService);

  private readonly section = this.resolveSection(
    this.route.snapshot.data['filter'] as RestaurantsFilter | undefined,
  );

  readonly title = this.section.title;
  readonly restaurants = this.section.items;
  readonly hasMore = this.section.hasMore;
  readonly isLoading = this.section.isLoading;
  /** Nearest only: no coordinates could be found, so nothing can be loaded. */
  readonly locationError = signal(false);

  // ---------- المحافظة / المدينة filters (my-city) ----------
  readonly showGovCityFilters = !!this.section.govCityFilters;
  readonly governmentId = signal<number | null>(null);
  readonly cityId = signal<number | null>(null);
  readonly governments = signal<DropdownItem[]>([]);
  readonly cities = signal<DropdownItem[]>([]);
  readonly hasGovCityFilter = computed(() => !!this.governmentId() || !!this.cityId());
  /** Value 0 = all. */
  readonly governmentOptions = computed<FormSelectOption[]>(() => [
    { value: 0, label: 'كل المحافظات' },
    ...this.governments().map((g) => ({ value: g.id, label: g.name })),
  ]);
  readonly cityOptions = computed<FormSelectOption[]>(() => [
    { value: 0, label: 'كل المدن' },
    ...this.cities().map((c) => ({ value: c.id, label: c.name })),
  ]);
  private _filtersUsed = false;

  private page = 1;
  private coords: { lat: number; lon: number } | null = null;

  async ngOnInit(): Promise<void> {
    if (this.showGovCityFilters) {
      this._commonData.getGovernments().subscribe({
        next: (list) => this.governments.set(list ?? []),
        error: (err) => console.error('Failed to load governments:', err),
      });
    }

    // The home page may have loaded page 1 already: keep it and continue from there.
    const loaded = this.restaurants().length;
    if (loaded > 0) {
      this.page = Math.max(1, Math.ceil(loaded / 10));
      return;
    }
    await this.loadPage(1);
  }

  ngOnDestroy(): void {
    // The home section shares this list: don't leave it filtered.
    if (this._filtersUsed) this.section.reset?.();
  }

  onGovernmentChange(id: number | null): void {
    const governmentId = id ? Number(id) : null;
    this.governmentId.set(governmentId);
    this.cityId.set(null);
    this.cities.set([]);
    if (governmentId) {
      this._commonData.getCitiesByGovernmentId(governmentId).subscribe({
        next: (list) => this.cities.set(list ?? []),
        error: (err) => console.error('Failed to load cities:', err),
      });
    }
    this._filtersUsed = true;
    void this.loadPage(1);
  }

  onCityChange(id: number | null): void {
    this.cityId.set(id ? Number(id) : null);
    this._filtersUsed = true;
    void this.loadPage(1);
  }

  clearGovCityFilters(): void {
    this.onGovernmentChange(null);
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

    if (this.section.sendSavedLocation && !this.hasGovCityFilter()) {
      const saved = this.locationService.currentLocation();
      if (saved?.lat != null && saved?.lng != null) {
        params.extraParams = { lat: saved.lat, lon: saved.lng };
      }
    }

    if (this.showGovCityFilters) {
      const governmentId = this.governmentId();
      const cityId = this.cityId();
      params.extraParams = {
        ...params.extraParams,
        ...(governmentId ? { GovernmentId: governmentId } : {}),
        ...(cityId ? { CityId: cityId } : {}),
      };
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

    if (filter === 'my-city') {
      return {
        title: 'عرض حسب المدن',
        items: s.govAndCity,
        hasMore: s.govAndCityHasNext,
        isLoading: s.isLoadingGovAndCity,
        load: (p) => s.loadGovAndCity(p),
        needsLocation: false,
        sendSavedLocation: true,
        govCityFilters: true,
        reset: () => s.resetGovAndCity(),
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
