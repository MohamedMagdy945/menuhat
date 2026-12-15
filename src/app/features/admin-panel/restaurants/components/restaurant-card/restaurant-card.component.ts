import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';
import { AdminMenu } from '../../models/admin-menu.model';
import { AdminRestaurantRow } from '../../models/admin-restaurant-row.model';

const COMPACT_NUMBER = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** One restaurant in the admin restaurants grid. */
@Component({
  selector: 'app-admin-restaurant-card',
  imports: [],
  templateUrl: './restaurant-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class AdminRestaurantCardComponent {
  readonly row = input.required<AdminRestaurantRow>();
  /** True while this restaurant is being deleted. */
  readonly deleting = input(false);
  /** True while the visibility of this restaurant is being changed. */
  readonly toggling = input(false);
  /** True while the open / closed status of this restaurant is being changed. */
  readonly togglingOpen = input(false);

  /** Visits in compact form, e.g. 14.2K. */
  readonly visitsLabel = computed(() => COMPACT_NUMBER.format(this.row().menu.visitsCount ?? 0));
  /** Average rating with one decimal, e.g. 4.8. */
  readonly rateLabel = computed(() => (this.row().menu.rate ?? 0).toFixed(1));

  readonly edit = output<AdminMenu>();
  readonly delete = output<AdminMenu>();
  readonly toggleVisibility = output<AdminMenu>();
  readonly toggleOpen = output<AdminMenu>();

  private readonly _router = inject(Router);

  /**
   * Card click → restaurant page (details on the basic data tab). Clicks on the switch, the
   * edit / delete buttons and the PDF / QR links are ignored here.
   * GetMenu does not return the address, so it is passed in the router state.
   */
  openDetails(event: Event): void {
    if ((event.target as HTMLElement | null)?.closest('button, a')) return;
    const menu = this.row().menu;
    if (menu.serial) {
      this._router.navigate(['/admin/restaurants', menu.serial, 'edit'], {
        state: { address: menu.address ?? '' },
      });
    } else if (menu.menuId) {
      this._router.navigate(['/admin/restaurants/menu', menu.menuId, 'edit']);
    }
  }

  onLogoError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith('/images/default-restaurant.webp')) {
      img.src = '/images/default-restaurant.webp';
    }
  }
}
