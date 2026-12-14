export interface SidebarNavItem {
  id: string;
  label: string;
  icon: string;
  route: string;
  exact?: boolean;
  /** Query params of the link; the item is then active only when they match exactly. */
  queryParams?: Record<string, string>;
  badge?: string;
  badgeVariant?: 'primary' | 'success' | 'warning' | 'info' | 'danger';
  hasLiveIndicator?: boolean;
}
