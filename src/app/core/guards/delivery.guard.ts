import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserDataService } from '../services/userData.service';

/**
 * Delivery company layout (`/delivery-company/**`): needs a delivery company / driver session.
 * No session → `/login-delivery-company`; another signed-in role → that role's own layout.
 */
export const deliveryGuard: CanActivateFn = () => {
  const userData = inject(UserDataService);
  const router = inject(Router);
  const homeUrl = userData.getRoleHomeUrl();
  if (homeUrl === '/delivery-company') return true;
  if (!userData.getToken() || !homeUrl) {
    return router.createUrlTree(['/login-delivery-company']);
  }
  return router.createUrlTree([homeUrl]);
};
