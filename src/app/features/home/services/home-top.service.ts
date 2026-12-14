import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { environment } from '../../../core/environments/environment';
import { USE_GLOBAL_LOADING } from '../../../core/loading/loading-context';
import { Restaurant } from '../../restaurants/models/restaurant.model';
import { HomeTopResponse } from '../models/home-top-response.model';

/**
 * Home restaurant sections (رائج الآن, الأكثر زيارة, الأقرب, الأعلى تقييماً, حسب المدن)
 * from one call: GET /EMHome/GetAllTop. Loaded once per session; the "عرض الكل" pages keep
 * their own paginated EMHomeApp lists in RestaurantsService.
 */
@Injectable({
  providedIn: 'root',
})
export class HomeTopService {
  private readonly _http = inject(HttpClient);

  readonly trends = signal<Restaurant[]>([]);
  readonly nearest = signal<Restaurant[]>([]);
  readonly visits = signal<Restaurant[]>([]);
  readonly rates = signal<Restaurant[]>([]);
  /** topGovAndCity flattened (governments in API order, each with its restaurants). */
  readonly govAndCity = signal<Restaurant[]>([]);

  readonly isLoading = signal(false);
  readonly isLoaded = signal(false);

  ensureLoaded(): void {
    if (this.isLoaded() || this.isLoading()) return;
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    const context = new HttpContext().set(USE_GLOBAL_LOADING, true);

    this._http
      .get<HomeTopResponse>(`${environment.apiUrl}/EMHome/GetAllTop`, { context })
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (response) => {
          this.trends.set(response?.topTrends ?? []);
          this.nearest.set(response?.topNearest ?? []);
          this.visits.set(response?.topVisits ?? []);
          this.rates.set(response?.topRates ?? []);
          this.govAndCity.set((response?.topGovAndCity ?? []).flatMap((gov) => gov.details ?? []));
          this.isLoaded.set(true);
        },
        error: (error) => console.error('Failed to load /EMHome/GetAllTop:', error),
      });
  }
}
