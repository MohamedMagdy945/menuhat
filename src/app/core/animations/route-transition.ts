import { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';

/** Full primary path of a router state snapshot (query params and fragment excluded). */
function pathOf(snapshot: ActivatedRouteSnapshot): string {
  let path = '';
  for (let route: ActivatedRouteSnapshot | null = snapshot; route; route = route.firstChild) {
    const segment = route.url.map((s) => s.path).join('/');
    if (segment) path += `/${segment}`;
  }
  return path;
}

/**
 * Route view transitions only run when the page itself changes. Navigations that only
 * change query params (search, filters, paging) keep the page in place, so they are skipped.
 * The animation itself (a short viewport crossfade) lives in `src/motion.css`.
 */
export function onRouteViewTransition({ transition, from, to }: ViewTransitionInfo): void {
  if (pathOf(from) === pathOf(to)) transition.skipTransition();
}
