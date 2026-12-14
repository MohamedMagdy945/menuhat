import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { UserDataService } from '../../../../core/services/userData.service';
import { resolveAdminFileUrl } from '../../../../features/admin-panel/utils/admin-file-url';
import { SidebarNavItem } from '../../../dashboard-layout/models/sidebar-nav-item.model';

/** Sidebar of the delivery company layout (same look as the admin sidebar, shared CSS). */
@Component({
  selector: 'app-delivery-company-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './delivery-company-sidebar.component.html',
  styleUrl: '../../../admin-panel-layout/components/admin-sidebar/admin-sidebar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryCompanySidebarComponent {
  private readonly _userData = inject(UserDataService);
  private readonly _router = inject(Router);

  readonly isMobileOpen = input(false);
  readonly closed = output<void>();

  /** Signed-in delivery company / driver (from DeliveryCompany/login). */
  readonly session = this._userData.deliverySession;
  readonly userName = computed(() => {
    const s = this.session();
    return s?.nameAr?.trim() || s?.nameEn?.trim() || 'شركة التوصيل';
  });
  readonly roleLabel = computed(() =>
    this.session()?.kind === 'driver' ? 'مندوب توصيل' : 'شركة توصيل',
  );
  /** Company logo (file server URL); empty for drivers or when missing. */
  readonly logoUrl = computed(() => resolveAdminFileUrl(this.session()?.logoUrl));
  readonly userInitials = computed(() =>
    this.userName()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase(),
  );

  /** A driver only has طلباتي; a company has its orders, drivers and profile. */
  readonly navItems = computed<SidebarNavItem[]>(() =>
    this.session()?.kind === 'driver'
      ? [
          {
            id: 'my-orders',
            label: 'طلباتي',
            icon: 'assignment',
            route: '/delivery-company/my-orders',
          },
        ]
      : [
          {
            id: 'orders',
            label: 'الطلبات',
            icon: 'receipt_long',
            route: '/delivery-company/orders',
          },
          { id: 'delivery', label: 'المناديب', icon: 'moped', route: '/delivery-company/delivery' },
          {
            id: 'subscriptions',
            label: 'الاشتراكات',
            icon: 'workspace_premium',
            route: '/delivery-company/subscriptions',
          },
          {
            id: 'profile',
            label: 'الملف الشخصي',
            icon: 'account_circle',
            route: '/delivery-company/profile',
          },
        ],
  );

  close(): void {
    this.closed.emit();
  }

  logout(): void {
    this.close();
    this._userData.clearUserData();
    this._router.navigate(['/login-delivery-company']);
  }
}
