import { RestaurantOpenStateSource } from '../models/restaurant-open-state-source.model';

/**
 * Resolves a restaurant's open/closed state strictly from `statusOpen` (`1` = open, `0` = closed).
 * Returns `null` when `statusOpen` is missing (`null` / `undefined`).
 */
export function resolveRestaurantOpen(
  source: RestaurantOpenStateSource | null | undefined,
): boolean | null {
  if (source?.statusOpen === undefined || source?.statusOpen === null) return null;
  return Number(source.statusOpen) === 1;
}

/** Boolean wrapper over `resolveRestaurantOpen` (`statusOpen === 1` → true; otherwise `fallback`). */
export function isRestaurantStatusOpen(
  source: RestaurantOpenStateSource | null | undefined,
  fallback = false,
): boolean {
  return resolveRestaurantOpen(source) ?? fallback;
}
