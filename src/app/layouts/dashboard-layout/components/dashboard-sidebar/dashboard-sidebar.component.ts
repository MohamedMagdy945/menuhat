import { Component, inject, ChangeDetectionStrategy, computed } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DashboardService } from '../../../../features/dashboard/dashboard/dashboard.service';
import { SidebarNavItem } from '../../models/sidebar-nav-item.model';
import { UserDataService } from '../../../../core/services/userData.service';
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
  private readonly _userData = inject(UserDataService);
  private readonly _subscriptions = inject(SubscriptionsService);

  /**
   * Owners who are not subscribed (free trial or expired) get the الاشتراكات page.
   * Login sends `isSubscriber`; GetRequestInfo (once loaded) is the fresher source.
   */
  readonly showSubscriptions = computed(() => {
    const info = this._subscriptions.info();
    return info ? !info.isSubscriber : this._userData.currentUser()?.isSubscriber !== true;
  });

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
      badge: '18',
      badgeVariant: 'primary',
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

  readonly navItems = computed<SidebarNavItem[]>(() => {
    if (!this.showSubscriptions()) return this.baseNavItems;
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
    return [...this.baseNavItems.slice(0, -1), subscriptions, ...this.baseNavItems.slice(-1)];
  });

  constructor() {
    if (this.showSubscriptions()) this._subscriptions.loadInfo();
  }

  closeMobile(): void {
    this.dashboardService.closeMobile();
  }
}
