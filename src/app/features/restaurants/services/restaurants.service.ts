import { Injectable, inject, signal, WritableSignal } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { finalize, Subscription } from 'rxjs';

import { USE_GLOBAL_LOADING } from '../../../core/loading/loading-context';
import { Restaurant } from '../models/restaurant.model';
import { RestaurantQueryParams } from '../models/restaurant-query-params.model';
import { RestaurantResponse } from '../models/restaurant-response.model';
import { LoadRestaurantsParams } from '../models/load-restaurants-params.model';
import { USER_API_ENDPOINTS } from '../../../core/constants/user-api.constants';
@Injectable({
  providedIn: 'root',
})
export class RestaurantsService {
  private readonly http = inject(HttpClient);

  // ============================================
  // Top Visits
  // ============================================
  readonly topVisits = signal<Restaurant[]>([]);
  readonly topVisitsHasNext = signal(true);
  readonly isLoadingTopVisits = signal(false);

  loadTopVisits(
    pageNumber: number,
    pageSize: number,
    options?: { globalLoading?: boolean; extraParams?: Partial<RestaurantQueryParams> },
  ): void;
  loadTopVisits(params?: LoadRestaurantsParams): void;
  loadTopVisits(
    pageOrParams: number | LoadRestaurantsParams = 1,
    pageSizeArg: number = 10,
    optionsArg: { globalLoading?: boolean; extraParams?: Partial<RestaurantQueryParams> } = {},
  ): void {
    const { pageNumber, pageSize, globalLoading, extraParams } = this.resolveParams(
      pageOrParams,
      pageSizeArg,
      optionsArg,
    );

    this.fetchRestaurants({
      endpoint: USER_API_ENDPOINTS.topVisitedRestaurants,
      pageNumber,
      pageSize,
      globalLoading,
      extraParams,
      itemsSignal: this.topVisits,
      hasNextSignal: this.topVisitsHasNext,
      isLoadingSignal: this.isLoadingTopVisits,
    });
  }

  // ============================================
  // Nearest Restaurants
  // ============================================
  readonly nearestRestaurants = signal<Restaurant[]>([]);
  readonly nearestRestaurantsHasNext = signal(true);
  readonly isLoadingNearestRestaurants = signal(false);

  loadNearestRestaurants(
    pageNumber: number,
    pageSize: number,
    options?: { globalLoading?: boolean; extraParams?: Partial<RestaurantQueryParams> },
  ): void;
  loadNearestRestaurants(params?: LoadRestaurantsParams): void;
  loadNearestRestaurants(
    pageOrParams: number | LoadRestaurantsParams = 1,
    pageSizeArg: number = 10,
    optionsArg: { globalLoading?: boolean; extraParams?: Partial<RestaurantQueryParams> } = {},
  ): void {
    const { pageNumber, pageSize, globalLoading, extraParams } = this.resolveParams(
      pageOrParams,
      pageSizeArg,
      optionsArg,
    );

    this.fetchRestaurants({
      endpoint: USER_API_ENDPOINTS.nearestRestaurants,
      pageNumber,
      pageSize,
      globalLoading,
      extraParams,
      itemsSignal: this.nearestRestaurants,
      hasNextSignal: this.nearestRestaurantsHasNext,
      isLoadingSignal: this.isLoadingNearestRestaurants,
    });
  }

  // ============================================
  // Top Rates
  // ============================================
  readonly topRates = signal<Restaurant[]>([]);
  readonly topRatesHasNext = signal(true);
  readonly isLoadingTopRates = signal(false);

  loadTopRates(
    pageNumber: number,
    pageSize: number,
    options?: { globalLoading?: boolean; extraParams?: Partial<RestaurantQueryParams> },
  ): void;
  loadTopRates(params?: LoadRestaurantsParams): void;
  loadTopRates(
    pageOrParams: number | LoadRestaurantsParams = 1,
    pageSizeArg: number = 10,
    optionsArg: { globalLoading?: boolean; extraParams?: Partial<RestaurantQueryParams> } = {},
  ): void {
    const { pageNumber, pageSize, globalLoading, extraParams } = this.resolveParams(
      pageOrParams,
      pageSizeArg,
      optionsArg,
    );

    this.fetchRestaurants({
      endpoint: USER_API_ENDPOINTS.topRatedRestaurants,
      pageNumber,
      pageSize,
      globalLoading,
      extraParams,
      itemsSignal: this.topRates,
      hasNextSignal: this.topRatesHasNext,
      isLoadingSignal: this.isLoadingTopRates,
    });
  }

  // ============================================
  // Trends (رائج الآن)
  // ============================================
  readonly trends = signal<Restaurant[]>([]);
  readonly trendsHasNext = signal(true);
  readonly isLoadingTrends = signal(false);

  loadTrends(
    pageNumber: number,
    pageSize: number,
    options?: { globalLoading?: boolean; extraParams?: Partial<RestaurantQueryParams> },
  ): void;
  loadTrends(params?: LoadRestaurantsParams): void;
  loadTrends(
    pageOrParams: number | LoadRestaurantsParams = 1,
    pageSizeArg: number = 10,
    optionsArg: { globalLoading?: boolean; extraParams?: Partial<RestaurantQueryParams> } = {},
  ): void {
    const { pageNumber, pageSize, globalLoading, extraParams } = this.resolveParams(
      pageOrParams,
      pageSizeArg,
      optionsArg,
    );

    this.fetchRestaurants({
      endpoint: USER_API_ENDPOINTS.trendingRestaurants,
      pageNumber,
      pageSize,
      globalLoading,
      extraParams,
      itemsSignal: this.trends,
      hasNextSignal: this.trendsHasNext,
      isLoadingSignal: this.isLoadingTrends,
    });
  }

  // ============================================
  // By government & city (مطاعم في مدينتك) — lat/lon sent when known
  // ============================================
  readonly govAndCity = signal<Restaurant[]>([]);
  readonly govAndCityHasNext = signal(true);
  readonly isLoadingGovAndCity = signal(false);

  private _govAndCityRequest?: Subscription;

  /**
   * GET /EMHomeApp/GetByGovAndCity?SortField=RowNo[&GovernmentId&CityId][&lat&lon]&PageNumber&PageSize.
   * A new request cancels the one in flight (filters can change while a page is loading).
   */
  loadGovAndCity(params: LoadRestaurantsParams = {}): void {
    const { pageNumber, pageSize, globalLoading, extraParams } = this.resolveParams(params, 10, {});

    this._govAndCityRequest?.unsubscribe();
    this.isLoadingGovAndCity.set(true);

    const query: Record<string, string | number | boolean> = {
      SortField: 'RowNo',
      ...(extraParams as Record<string, string | number | boolean>),
      PageNumber: pageNumber,
      PageSize: pageSize,
    };
    const context = new HttpContext().set(USE_GLOBAL_LOADING, globalLoading);

    this._govAndCityRequest = this.http
      .get<RestaurantResponse>(USER_API_ENDPOINTS.restaurantsByGovAndCity, {
        params: query,
        context,
      })
      .pipe(finalize(() => this.isLoadingGovAndCity.set(false)))
      .subscribe({
        next: (response) => {
          const items = Array.isArray(response.result) ? response.result : [];
          if (pageNumber === 1) this.govAndCity.set(items);
          else this.govAndCity.update((current) => [...current, ...items]);
          this.govAndCityHasNext.set(items.length >= pageSize);
        },
        error: (error) => {
          console.error('Failed to load restaurants from /EMHomeApp/GetByGovAndCity:', error);
          if (pageNumber === 1) {
            this.govAndCity.set([]);
            this.govAndCityHasNext.set(false);
          }
        },
      });
  }

  /** Drops the list so the home section reloads its default (unfiltered) page. */
  resetGovAndCity(): void {
    this._govAndCityRequest?.unsubscribe();
    this.govAndCity.set([]);
    this.govAndCityHasNext.set(true);
    this.isLoadingGovAndCity.set(false);
  }

  // ============================================
  // Helper Methods
  // ============================================
  private resolveParams(
    pageOrParams: number | LoadRestaurantsParams,
    pageSizeArg: number,
    optionsArg: { globalLoading?: boolean; extraParams?: Partial<RestaurantQueryParams> },
  ): {
    pageNumber: number;
    pageSize: number;
    globalLoading: boolean;
    extraParams: Partial<RestaurantQueryParams>;
  } {
    if (typeof pageOrParams === 'number') {
      return {
        pageNumber: pageOrParams,
        pageSize: pageSizeArg ?? 10,
        globalLoading: optionsArg.globalLoading ?? true,
        extraParams: optionsArg.extraParams ?? {},
      };
    }

    const pageNumber = pageOrParams?.pageNumber ?? pageOrParams?.PageNumber ?? 1;

    const pageSize = pageOrParams?.pageSize ?? pageOrParams?.PageSize ?? pageSizeArg ?? 10;

    return {
      pageNumber,
      pageSize,
      globalLoading: pageOrParams?.globalLoading ?? true,
      extraParams: pageOrParams?.extraParams ?? {},
    };
  }

  private fetchRestaurants({
    endpoint,
    pageNumber,
    pageSize,
    globalLoading,
    extraParams,
    itemsSignal,
    hasNextSignal,
    isLoadingSignal,
  }: {
    endpoint: string;
    pageNumber: number;
    pageSize: number;
    globalLoading: boolean;
    extraParams: Partial<RestaurantQueryParams>;
    itemsSignal: WritableSignal<Restaurant[]>;
    hasNextSignal: WritableSignal<boolean>;
    isLoadingSignal: WritableSignal<boolean>;
  }): void {
    if (isLoadingSignal()) {
      return;
    }

    isLoadingSignal.set(true);

    const params: Record<string, string | number | boolean> = {
      SortField: 'rowNo',
      ...(extraParams as Record<string, string | number | boolean>),
      PageNumber: pageNumber,
      PageSize: pageSize,
    };

    const context = new HttpContext().set(USE_GLOBAL_LOADING, globalLoading);

    this.http
      .get<RestaurantResponse>(endpoint, {
        params,
        context,
      })
      .pipe(
        finalize(() => {
          isLoadingSignal.set(false);
        }),
      )
      .subscribe({
        next: (response) => {
          const items = Array.isArray(response.result) ? response.result : [];

          if (pageNumber === 1) {
            itemsSignal.set(items);
          } else {
            itemsSignal.update((current) => [...current, ...items]);
          }

          hasNextSignal.set(items.length >= pageSize);
        },
        error: (error) => {
          console.error(`Failed to load restaurants from ${endpoint}:`, error);
          if (pageNumber === 1) {
            hasNextSignal.set(false);
          }
        },
      });
  }
}
