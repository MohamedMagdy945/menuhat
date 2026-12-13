import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { CustomerDrawerPanel } from '../../../../core/models/customer-drawer-panel.model';
import { CustomerDrawerService } from '../../../../core/services/customer-drawer.service';
import { CartService } from '../../../cart/cart.service';
import { FavoritesService } from '../../../favorites/favorites.service';
import { NotificationsService } from '../../../notifications/services/notifications.service';

/** Round header button (with badge) that opens the customer side drawer on one panel. */
@Component({
  selector: 'app-customer-drawer-trigger',
  templateUrl: './customer-drawer-trigger.component.html',
  host: { class: 'inline-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerDrawerTriggerComponent {
  private readonly _drawer = inject(CustomerDrawerService);
  private readonly _cart = inject(CartService);
  private readonly _favorites = inject(FavoritesService);
  private readonly _notifications = inject(NotificationsService);

  readonly panel = input.required<CustomerDrawerPanel>();
  readonly variant = input<'desktop' | 'mobile-header' | 'floating'>('desktop');

  readonly isActive = computed(() => this._drawer.activePanel() === this.panel());
  readonly isNotifications = computed(() => this.panel() === 'notifications');

  readonly icon = computed(() => {
    switch (this.panel()) {
      case 'cart':
        return 'shopping_cart';
      case 'favorites':
        return 'favorite';
      default:
        return 'notifications';
    }
  });

  readonly label = computed(() => {
    switch (this.panel()) {
      case 'cart':
        return 'سلة المشتريات';
      case 'favorites':
        return 'المفضلة';
      default:
        return 'الإشعارات';
    }
  });

  readonly count = computed(() => {
    switch (this.panel()) {
      case 'cart':
        return this._cart.cartCount();
      case 'favorites':
        return this._favorites.favorites().length;
      default:
        return this._notifications.unreadCount();
    }
  });

  toggle(): void {
    this._drawer.toggle(this.panel());
  }
}
