import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { UserDataService } from '../services/userData.service';

/**
 * Applied to the main (customer) layout: a signed-in admin, restaurant owner or delivery
 * company / driver is sent to their own layout (`/admin`, `/dashboard`, `/delivery-company`).
 */
export const roleRedirectGuard: CanActivateFn & CanActivateChildFn = (_route, state) => {
  // A restaurant's public page stays open to every role, e.g. the owner's «عرض المنيو الإلكتروني».
  if (PUBLIC_RESTAURANT_PAGE.test(state.url)) return true;
  const homeUrl = inject(UserDataService).getRoleHomeUrl();
  return homeUrl ? inject(Router).createUrlTree([homeUrl]) : true;
};

/** `/restaurants/:serial` (with or without a query / fragment). */
const PUBLIC_RESTAURANT_PAGE = /^\/restaurants\/[^/?#]+(?:[?#].*)?$/;

/**
 * Allows a role-specific layout only for the matching role (`/admin`, `/dashboard` or
 * `/delivery-company`).
 * Any other signed-in user is redirected to their own layout, or `/home` for customers.
 * Use after `authGuard`, which handles the no-token case.
 */
export const roleGuard =
  (layoutUrl: '/admin' | '/dashboard' | '/delivery-company'): CanActivateFn =>
  () => {
    const homeUrl = inject(UserDataService).getRoleHomeUrl();
    if (homeUrl === layoutUrl) {
      return true;
    }
    return inject(Router).createUrlTree([homeUrl ?? '/home']);
  };
