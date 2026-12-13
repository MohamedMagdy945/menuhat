import { Restaurant } from '../models/restaurant.model';

/** True for a usable backend id (a positive integer) — never `undefined`, `null`, `NaN` or 0. */
export function isValidMenuId(id: unknown): id is number {
  return typeof id === 'number' && Number.isInteger(id) && id > 0;
}

/**
 * The restaurant's menu id (the id the Subscribe / Unsubscribe endpoints expect).
 * Home sections send it as `eMenuId` (their `emSponseredId` is the sponsorship row, not the
 * menu), GetMyMenus as `menuId`, other lists as `id`. Returns null when none is a valid id.
 */
export function getRestaurantMenuId(restaurant: Restaurant | null | undefined): number | null {
  if (!restaurant) return null;
  if (isValidMenuId(restaurant.eMenuId)) return restaurant.eMenuId;
  if (isValidMenuId(restaurant.menuId)) return restaurant.menuId;
  if (isValidMenuId(restaurant.id)) return restaurant.id;
  return null;
}
