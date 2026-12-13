import { HttpClient, HttpParams } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { map, Observable, tap, throwError } from 'rxjs';
import { environment } from '../../core/environments/environment';
import { LocationService } from '../../core/services/location.service';
import { UserDataService } from '../../core/services/userData.service';
import { Restaurant } from '../restaurants/models/restaurant.model';
import { getRestaurantMenuId, isValidMenuId } from '../restaurants/utils/restaurant-menu-id';

/**
 * The customer's restaurant subscriptions (اشتراكاتي).
 * GET /EMHome/GetMyMenus?lat&lon → { result: Restaurant[] } (items carry the id as `menuId`,
 * home cards as `eMenuId` — compare them only through `getRestaurantMenuId`),
 * POST /EMHome/Subscribe/{menuId},
 * POST /EMHome/Unsubscribe/{menuId}.
 */
@Injectable({
  providedIn: 'root',
})
export class SubscriptionsService {
  private readonly _http = inject(HttpClient);
  private readonly _location = inject(LocationService);
  private readonly _userData = inject(UserDataService);
  private readonly _api = `${environment.apiUrl}/EMHome`;

  readonly subscriptions = signal<Restaurant[]>([]);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);
  /** True once the list has been loaded at least once (subscribe buttons can trust it). */
  readonly isLoaded = signal(false);

  constructor() {
    // A different account (login / logout) must not see the previous user's list.
    const token = this._userData.token;
    let previous = untracked(token);
    effect(() => {
      const current = token();
      if (current === previous) return;
      previous = current;
      untracked(() => {
        this.subscriptions.set([]);
        this.isLoaded.set(false);
        this.error.set(null);
      });
    });
  }

  /** Menu ids of the subscribed restaurants (items whose id cannot be resolved are skipped). */
  readonly subscribedIds = computed(
    () =>
      new Set(
        this.subscriptions()
          .map((r) => getRestaurantMenuId(r))
          .filter((id): id is number => id !== null),
      ),
  );

  isSubscribed(menuId: number | null | undefined): boolean {
    return isValidMenuId(menuId) && this.subscribedIds().has(menuId);
  }

  /** Loads the list once per session (signed-in users only) — used by subscribe buttons. */
  ensureLoaded(): void {
    if (this._hasToken() && !this.isLoaded() && !this.isLoading()) this.load();
  }

  /** Loads the list; sends the saved delivery location (lat/lon) when there is one. */
  load(): void {
    const location = this._location.currentLocation();
    let params = new HttpParams();
    if (location?.lat != null && location?.lng != null) {
      params = params.set('lat', location.lat).set('lon', location.lng);
    }

    this.isLoading.set(true);
    this.error.set(null);
    this._http
      .get<{ result?: Restaurant[] | null } | null>(`${this._api}/GetMyMenus`, { params })
      .pipe(map((res) => (Array.isArray(res?.result) ? res.result : [])))
      .subscribe({
        next: (list) => {
          this.subscriptions.set(list);
          this.isLoading.set(false);
          this.isLoaded.set(true);
        },
        error: (err) => {
          console.error('Failed to load subscriptions:', err);
          this.isLoading.set(false);
          this.error.set('تعذر تحميل اشتراكاتك');
        },
      });
  }

  private _hasToken(): boolean {
    return !!this._userData.getToken();
  }

  /** POST /EMHome/Subscribe/{menuId}; adds the restaurant to the list when given. */
  subscribe(menuId: number | null | undefined, restaurant?: Restaurant): Observable<unknown> {
    // Never call the endpoint with `undefined` / `null` / `NaN` in the URL.
    if (!isValidMenuId(menuId)) return this._invalidId('Subscribe', menuId);
    return this._http.post(`${this._api}/Subscribe/${menuId}`, null).pipe(
      tap(() => {
        if (restaurant && !this.isSubscribed(menuId)) {
          this.subscriptions.update((list) => [restaurant, ...list]);
        } else if (!restaurant) {
          this.load();
        }
      }),
    );
  }

  /** POST /EMHome/Unsubscribe/{menuId}; removes it from the list. */
  unsubscribe(menuId: number | null | undefined): Observable<unknown> {
    if (!isValidMenuId(menuId)) return this._invalidId('Unsubscribe', menuId);
    return this._http
      .post(`${this._api}/Unsubscribe/${menuId}`, null)
      .pipe(
        tap(() =>
          this.subscriptions.update((list) =>
            list.filter((r) => getRestaurantMenuId(r) !== menuId),
          ),
        ),
      );
  }

  private _invalidId(action: string, menuId: unknown): Observable<never> {
    return throwError(() => new Error(`${action}: invalid menu id (${String(menuId)})`));
  }
}
