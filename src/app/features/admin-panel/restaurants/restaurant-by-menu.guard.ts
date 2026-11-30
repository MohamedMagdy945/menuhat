import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AdminRestaurantsService } from './admin-restaurants.service';

/**
 * `/admin/restaurants/menu/:menuId/edit/...` → `/admin/restaurants/:serial/edit/...`.
 * For pages that only know the menu id (e.g. products: categories carry no serial).
 * Resolves the serial via GET /Admin/GetMenu/{id}; unknown menus go back to the list.
 */
export const restaurantByMenuGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const menuId = Number(route.paramMap.get('menuId'));
  const list = router.parseUrl('/admin/restaurants');
  if (!menuId) return list;

  const [path, query = ''] = state.url.split('?');
  const rest = path.split(`/menu/${menuId}/edit`)[1] ?? '';

  return inject(AdminRestaurantsService)
    .getMenu(menuId)
    .pipe(
      map((menu) =>
        menu?.serial
          ? router.parseUrl(
              `/admin/restaurants/${encodeURIComponent(menu.serial)}/edit${rest}${query ? `?${query}` : ''}`,
            )
          : list,
      ),
      catchError(() => of(list)),
    );
};
