import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { resolveAdminFileUrl } from '../../../utils/admin-file-url';
import { isRestaurantStatusOpen } from '../../../../../shared/utils/restaurant-open-status';
import { AdminDashboardService } from '../../admin-dashboard.service';
import { AdminTopVisitedRestaurant } from '../../models/admin-top-visited-restaurant.model';

/** Dashboard section: the most visited restaurant (GET /Admin/GetTopVisits). */
@Component({
  selector: 'app-admin-top-visited-restaurant',
  imports: [DecimalPipe, RouterLink],
  templateUrl: './top-visited-restaurant.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class AdminTopVisitedRestaurantComponent {
  private readonly _dashboardService = inject(AdminDashboardService);

  readonly restaurant = signal<AdminTopVisitedRestaurant | null>(null);
  readonly isLoading = signal(true);
  readonly error = signal<string | null>(null);
  readonly logoBroken = signal(false);

  readonly view = computed(() => {
    const r = this.restaurant();
    if (!r) return null;
    const name = r.clientName?.trim() || r.clientName_En?.trim() || 'فارغ';
    return {
      id: r.id,
      name,
      initial: name.charAt(0),
      field: r.field_Ar || null,
      location: [r.city_Ar, r.government_Ar].filter(Boolean).join('، ') || null,
      logoUrl: this.logoBroken() ? '' : resolveAdminFileUrl(r.logoURL),
      visits: r.visitsCount ?? 0,
      rate: r.rate,
      isOpen: isRestaurantStatusOpen(r),
      isSponsor: !!r.isSponser,
    };
  });

  private _request?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this._request?.unsubscribe());
    this.load();
  }

  load(): void {
    this._request?.unsubscribe();
    this.isLoading.set(true);
    this.error.set(null);
    this.logoBroken.set(false);

    this._request = this._dashboardService.getTopVisited().subscribe({
      next: (restaurant) => {
        this.restaurant.set(restaurant);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load the most visited restaurant:', err);
        this.error.set('تعذر تحميل المطعم الأكثر زيارة');
        this.isLoading.set(false);
      },
    });
  }
}
