import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';

import { ResponsiveService } from '../../core/services/responsive.service';

import { HomeRestaurantsComponent } from './components/home-restaurants/home-restaurants.component';
import { HomeMenuItemsComponent } from './components/home-menu-items/home-menu-items.component';
import { HomeMobileFirstSection } from './components/home-mobile-first-section/home-mobile-first-section.component';
import { HomeDesktopFirstSection } from './components/home-desktop-first-section/home-desktop-first-section.component';
import { HomeTopService } from './services/home-top.service';
import { MenuItemService } from '../menu-items/menu-items.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-home',
  imports: [
    HomeMenuItemsComponent,
    HomeRestaurantsComponent,
    HomeMobileFirstSection,
    HomeDesktopFirstSection,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent implements OnInit {
  private readonly responsiveService = inject(ResponsiveService);

  readonly isMobile = this.responsiveService.isMobile;

  protected readonly menuItemService = inject(MenuItemService);
  protected readonly homeTopService = inject(HomeTopService);
  protected readonly subscriptionsService = inject(SubscriptionsService);

  ngOnInit(): void {
    // ============================================
    // My Subscriptions (اشتراكاتي) — signed-in users only, once per session
    // ============================================
    this.subscriptionsService.ensureLoaded();

    // ============================================
    // Most Requested Menu Items
    // ============================================

    // Load only if there is no data already
    if (this.menuItemService.mostRequested().length === 0) {
      this.menuItemService.loadMostRequested({
        globalLoading: true,
      });
    }

    // ============================================
    // Restaurant sections — all from one call: GET /EMHome/GetAllTop
    // ============================================
    this.homeTopService.ensureLoaded();
  }
}
