import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { DeliverySession } from '../models/delivery-session.model';
import { UserDataService } from '../services/userData.service';

/** Home page of each delivery account kind inside `/delivery-company`. */
export function deliveryHomeUrl(kind: DeliverySession['kind'] | undefined): string {
  return kind === 'driver' ? '/delivery-company/my-orders' : '/delivery-company/orders';
}

/**
 * Pages of `/delivery-company/**` that belong to one account kind: a driver only has "طلباتي"
 * (my-orders); a company has orders, drivers and profile. The other kind goes to its own home.
 * Runs after `deliveryGuard` (the session exists).
 */
export function deliveryKindGuard(kind: DeliverySession['kind']): CanActivateFn {
  return () => {
    const current = inject(UserDataService).deliverySession()?.kind;
    if (current === kind) return true;
    return inject(Router).createUrlTree([deliveryHomeUrl(current)]);
  };
}
