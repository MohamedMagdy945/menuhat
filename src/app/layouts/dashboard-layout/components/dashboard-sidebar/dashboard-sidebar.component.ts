import { Component, inject, ChangeDetectionStrategy, computed, signal } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';
import { DashboardService } from '../../../../features/dashboard/dashboard/dashboard.service';
import { SidebarNavItem } from '../../models/sidebar-nav-item.model';
import { SubscriptionsService } from '../../../../features/dashboard/subscriptions/subscriptions.service';
import { UserDataService } from '../../../../core/services/userData.service';

/** الدعم الفني and الشكاوى share /dashboard/support; the `tab` query param tells them apart. */
const MATCH_WITH_QUERY: IsActiveMatchOptions = {
  paths: 'exact',
  queryParams: 'exact',
  matrixParams: 'ignored',
  fragment: 'ignored',
};
const MATCH_PATH_EXACT: IsActiveMatchOptions = { ...MATCH_WITH_QUERY, queryParams: 'ignored' };
const MATCH_PATH_SUBSET: IsActiveMatchOptions = { ...MATCH_PATH_EXACT, paths: 'subset' };

@Component({
  selector: 'app-dashboard-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './dashboard-sidebar.component.html',
  styleUrl: './dashboard-sidebar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardSidebarComponent {
  protected readonly dashboardService = inject(DashboardService);
  private readonly _subscriptions = inject(SubscriptionsService);
  private readonly _userData = inject(UserDataService);

  readonly isMobileOpen = this.dashboardService.isMobileOpen;
  readonly isCollapsed = this.dashboardService.isCollapsed;

  readonly restaurantName = computed(
    () => this.dashboardService.dashboardData()?.restaurant?.name || 'مطعمي',
  );
  /** Header: the owner's name (falls back to the restaurant name) and email from the session. */
  readonly ownerName = computed(() => {
    const user = this._userData.currentUser();
    return user?.fullName?.trim() || user?.username?.trim() || this.restaurantName();
  });
  readonly ownerEmail = computed(() => this._userData.currentUser()?.email?.trim() || '');
  readonly avatarError = signal(false);
  readonly avatarUrl = computed(() => {
    if (this.avatarError()) return '';
    const url = this.dashboardService.dashboardData()?.restaurant?.profileUrl;
    return url ? this.dashboardService.resolveImageUrl(url) : '';
  });
  readonly avatarInitial = computed(() => this.ownerName().trim().charAt(0) || '؟');

  private readonly baseNavItems: SidebarNavItem[] = [
    { id: 'home', label: 'الرئيسية', icon: 'home', route: '/dashboard', exact: true },
    { id: 'orders', label: 'الطلبات', icon: 'receipt_long', route: '/dashboard/orders' },
    { id: 'menu', label: 'المنيو', icon: 'menu_book', route: '/dashboard/menu' },
    {
      id: 'albums',
      label: 'ألبومات الصور',
      icon: 'photo_library',
      route: '/dashboard/albums',
    },
    {
      id: 'reports',
      label: 'التقارير (اليومية/الشهرية)',
      icon: 'bar_chart',
      route: '/dashboard/reports',
    },
    {
      id: 'most-ordered',
      label: 'المنتجات الأكثر طلباً',
      icon: 'star',
      route: '/dashboard/most-ordered',
    },
    {
      id: 'support',
      label: 'الدعم الفني',
      icon: 'support_agent',
      route: '/dashboard/support',
      queryParams: {},
    },
    {
      id: 'complaints',
      label: 'الشكاوى',
      icon: 'warning',
      route: '/dashboard/support',
      queryParams: { tab: 'tracking' },
    },
    {
      id: 'profile',
      label: 'الملف الشخصي',
      icon: 'person',
      route: '/dashboard/profile',
    },
  ];

  /** New orders waiting for acceptance (GET /Dashboard `statistics.newOrders`); hidden at 0. */
  readonly newOrdersCount = computed(
    () => Number(this.dashboardService.dashboardData()?.statistics?.newOrders) || 0,
  );

  private readonly itemsWithCounts = computed<SidebarNavItem[]>(() => {
    const count = this.newOrdersCount();
    return this.baseNavItems.map((item) =>
      item.id === 'orders' && count > 0
        ? { ...item, badge: count > 99 ? '99+' : String(count), badgeVariant: 'primary' as const }
        : item,
    );
  });

  readonly navItems = computed<SidebarNavItem[]>(() => {
    const base = this.itemsWithCounts();
    // الاشتراكات is shown to every owner (the page shows the current plan to subscribers);
    // the days-left badge appears only during the free trial.
    const info = this._subscriptions.info();
    const daysLeft = info?.isFreeTrail ? info.freeTrialDaysLeft : null;
    const subscriptions: SidebarNavItem = {
      id: 'subscriptions',
      label: 'الاشتراكات',
      icon: 'workspace_premium',
      route: '/dashboard/subscriptions',
      ...(daysLeft != null ? { badge: `${daysLeft} يوم`, badgeVariant: 'warning' as const } : {}),
    };
    // Before الدعم الفني.
    const supportIndex = base.findIndex((item) => item.id === 'support');
    return [...base.slice(0, supportIndex), subscriptions, ...base.slice(supportIndex)];
  });

  constructor() {
    // The orders badge needs GET /Dashboard even when the owner lands on another page.
    if (!this.dashboardService.dashboardData()) this.dashboardService.refreshDashboard();
    this._subscriptions.loadInfo();
  }

  matchOptions(item: SidebarNavItem): IsActiveMatchOptions {
    if (item.queryParams) return MATCH_WITH_QUERY;
    return item.exact ? MATCH_PATH_EXACT : MATCH_PATH_SUBSET;
  }

  closeMobile(): void {
    this.dashboardService.closeMobile();
  }

  logout(): void {
    this.closeMobile();
    this._userData.logout();
  }
}
