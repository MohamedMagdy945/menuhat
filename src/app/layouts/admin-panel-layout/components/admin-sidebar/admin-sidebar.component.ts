import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { UserDataService } from '../../../../core/services/userData.service';
import { SidebarNavItem } from '../../../dashboard-layout/models/sidebar-nav-item.model';

@Component({
  selector: 'app-admin-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './admin-sidebar.component.html',
  styleUrl: './admin-sidebar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminSidebarComponent {
  private readonly _userData = inject(UserDataService);

  readonly isMobileOpen = input(false);
  readonly closed = output<void>();

  readonly userName = computed(() => this._userData.currentUser()?.fullName || 'مدير النظام');
  readonly userInitials = computed(() =>
    this.userName()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase(),
  );

  private readonly _baseNavItems: SidebarNavItem[] = [
    { id: 'home', label: 'الرئيسية', icon: 'space_dashboard', route: '/admin', exact: true },
    { id: 'restaurants', label: 'المطاعم', icon: 'storefront', route: '/admin/restaurants' },
    { id: 'users', label: 'المستخدمين', icon: 'group', route: '/admin/users' },
    {
      id: 'delivery-companies',
      label: 'شركات التوصيل',
      icon: 'local_shipping',
      route: '/admin/delivery-companies',
    },
    { id: 'permissions', label: 'الصلاحيات', icon: 'shield_person', route: '/admin/permissions' },
    { id: 'complaints', label: 'الشكاوي', icon: 'support_agent', route: '/admin/complaints' },
    {
      id: 'system-images',
      label: 'صور النظام',
      icon: 'photo_library',
      route: '/admin/system-images',
    },
    { id: 'reports', label: 'التقارير', icon: 'bar_chart', route: '/admin/reports' },
  ];

  /** الصلاحيات is for the super admin only (login `isAdmin: true`). */
  readonly navItems = computed(() =>
    this._userData.isSuperAdmin()
      ? this._baseNavItems
      : this._baseNavItems.filter((item) => item.id !== 'permissions'),
  );

  close(): void {
    this.closed.emit();
  }

  logout(): void {
    this.close();
    this._userData.logout();
  }
}
