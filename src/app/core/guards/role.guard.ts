import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserDataService } from '../services/userData.service';

/**
 * Applied to the main (customer) layout: a signed-in admin, restaurant owner or delivery
 * company / driver is sent to their own layout (`/admin`, `/dashboard`, `/delivery-company`).
 */
export const roleRedirectGuard: CanActivateFn = () => {
  const homeUrl = inject(UserDataService).getRoleHomeUrl();
  return homeUrl ? inject(Router).createUrlTree([homeUrl]) : true;
};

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
