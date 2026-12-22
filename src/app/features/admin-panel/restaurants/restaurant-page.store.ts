import { Injectable, computed, signal } from '@angular/core';

/**
 * State of one restaurant's edit page (`/admin/restaurants/:serial/edit/...`).
 * Provided by the page shell (RestaurantEditComponent), so the tabs and every child page
 * rendered in its `<router-outlet>` (categories, sub categories, their forms, orders) share it.
 */
@Injectable()
export class RestaurantPageStore {
  readonly serial = signal('');
  /** Menu id; 0 until GetMenus/{serial} has loaded. */
  readonly menuId = signal(0);
  readonly clientName = signal('');
  readonly categoriesCount = signal(0);
  readonly albumsCount = signal(0);

  readonly ready = computed(() => this.menuId() > 0);

  /** Absolute router link inside this restaurant page, e.g. `link('categories', 12, 'edit')`. */
  link(...segments: (string | number)[]): (string | number)[] {
    return ['/admin/restaurants', this.serial(), 'edit', ...segments];
  }
}
