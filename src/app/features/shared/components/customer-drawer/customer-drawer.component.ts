import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';

import { CustomerDrawerPanel } from '../../../../core/models/customer-drawer-panel.model';
import { CustomerDrawerService } from '../../../../core/services/customer-drawer.service';
import { UserDataService } from '../../../../core/services/userData.service';
import { SideDrawerComponent } from '../../../../shared/components/side-drawer/side-drawer.component';
import { CartService } from '../../../cart/cart.service';
import { CartPanelComponent } from '../../../cart/components/cart-panel/cart-panel.component';
import { OrderCheckoutComponent } from '../../../cart/components/order-checkout/order-checkout.component';
import { RestaurantCartGroup } from '../../../cart/models/restaurant-cart-group.model';
import { FavoritesPanelComponent } from '../../../favorites/components/favorites-panel/favorites-panel.component';
import { NotificationsPanelComponent } from '../../../notifications/components/notifications-panel/notifications-panel.component';
import { NotificationsService } from '../../../notifications/services/notifications.service';

/**
 * The single customer side drawer (slides in from the left): cart, favorites and notifications
 * (one at a time). Mounted once in the main layout and driven by `CustomerDrawerService`.
 */
@Component({
  selector: 'app-customer-drawer',
  imports: [
    SideDrawerComponent,
    CartPanelComponent,
    FavoritesPanelComponent,
    NotificationsPanelComponent,
    OrderCheckoutComponent,
  ],
  templateUrl: './customer-drawer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerDrawerComponent implements OnInit {
  private readonly _drawer = inject(CustomerDrawerService);
  private readonly _userData = inject(UserDataService);
  private readonly _cart = inject(CartService);
  private readonly _notifications = inject(NotificationsService);

  readonly isOpen = this._drawer.isOpen;

  /** Keeps the last panel while the drawer plays its leave animation. */
  readonly shownPanel = linkedSignal<CustomerDrawerPanel | null, CustomerDrawerPanel>({
    source: this._drawer.activePanel,
    computation: (panel, previous) => panel ?? previous?.value ?? 'cart',
  });

  // Checkout modal (rendered after the drawer so it sits on top of it)
  readonly isCheckoutOpen = signal(false);
  /** Restaurant ordered on its own; null = order the whole cart. */
  readonly checkoutGroup = signal<RestaurantCartGroup | null>(null);
  readonly checkoutTotal = computed<number>(
    () =>
      this.checkoutGroup()?.subtotal ??
      this._cart.cartItems().reduce((acc, item) => acc + (item.total ?? 0), 0),
  );
  readonly checkoutItemCount = computed<number>(
    () => this.checkoutGroup()?.items.length ?? this._cart.cartItems().length,
  );

  ngOnInit(): void {
    // Header badges need the data before the drawer is opened.
    if (!this._userData.getToken()) return;
    if (!this._cart.cartData()) this._cart.GetCartsByUserId().subscribe({ error: () => {} });
    if (this._notifications.notifications().length === 0) this._notifications.loadNotifications();
  }

  close(): void {
    this._drawer.close();
  }

  /** Opens the checkout modal on top of the drawer (the drawer stays open behind it). */
  startCheckout(group: RestaurantCartGroup | null): void {
    this.checkoutGroup.set(group);
    this.isCheckoutOpen.set(true);
  }

  closeCheckout(): void {
    this.isCheckoutOpen.set(false);
    this.checkoutGroup.set(null);
  }
}
