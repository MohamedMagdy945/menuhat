import { Component, inject, ChangeDetectionStrategy, computed } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DashboardService } from '../../../../features/dashboard/dashboard/dashboard.service';
import { SidebarNavItem } from '../../models/sidebar-nav-item.model';
import { SubscriptionsService } from '../../../../features/dashboard/subscriptions/subscriptions.service';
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

  readonly isMobileOpen = this.dashboardService.isMobileOpen;
  readonly isCollapsed = this.dashboardService.isCollapsed;
  readonly restaurantName = computed(
    () => this.dashboardService.dashboardData()?.restaurant?.name || 'مطعمي',
  );

  readonly userProfile = {
    name: 'أحمد المحمد',
    email: 'ahmed.m@beitmandi.com',
    role: 'مدير المطعم',
    restaurant: 'مطعم بيت المندي',
  };

  /**
   * Only active pages with existing components in the dashboard
   */
  private readonly baseNavItems: SidebarNavItem[] = [
    {
      id: 'home',
      label: 'الرئيسية',
      icon: 'space_dashboard',
      route: '/dashboard',
      exact: true,
    },
    {
      id: 'orders',
      label: 'الطلبات',
      icon: 'receipt_long',
      route: '/dashboard/orders',
    },
    {
      id: 'menu',
      label: 'المنيو',
      icon: 'restaurant_menu',
      route: '/dashboard/menu',
    },
    {
      id: 'most-ordered',
      label: 'الأكثر طلباً',
      icon: 'stars',
      route: '/dashboard/most-ordered',
    },
    {
      id: 'reports',
      label: 'التقارير اليومية والشهرية',
      icon: 'bar_chart',
      route: '/dashboard/reports',
    },
    {
      id: 'support',
      label: 'الدعم الفني',
      icon: 'headset_mic',
      route: '/dashboard/support',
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
    // Before الدعم الفني (last item).
    return [...base.slice(0, -1), subscriptions, ...base.slice(-1)];
  });

  constructor() {
    // The orders badge needs GET /Dashboard even when the owner lands on another page.
    if (!this.dashboardService.dashboardData()) this.dashboardService.refreshDashboard();
    this._subscriptions.loadInfo();
  }

  closeMobile(): void {
    this.dashboardService.closeMobile();
  }
}
