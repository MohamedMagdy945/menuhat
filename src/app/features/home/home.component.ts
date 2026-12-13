import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';

import { ResponsiveService } from '../../core/services/responsive.service';
import { LocationService } from '../../core/services/location.service';

import { RestaurantsService } from '../restaurants/services/restaurants.service';

import { HomeRestaurantsComponent } from './components/home-restaurants/home-restaurants.component';
import { HomeMenuItemsComponent } from './components/home-menu-items/home-menu-items.component';
import { HomeMobileFirstSection } from './components/home-mobile-first-section/home-mobile-first-section.component';
import { HomeDesktopFirstSection } from './components/home-desktop-first-section/home-desktop-first-section.component';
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
  private readonly locationService = inject(LocationService);

  readonly isMobile = this.responsiveService.isMobile;

  protected readonly menuItemService = inject(MenuItemService);
  protected readonly restaurantsService = inject(RestaurantsService);
  protected readonly subscriptionsService = inject(SubscriptionsService);

  async ngOnInit(): Promise<void> {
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
    // Trending Restaurants (رائج الآن)
    // ============================================
    if (this.restaurantsService.trends().length === 0) {
      this.restaurantsService.loadTrends({
        pageNumber: 1,
        pageSize: 10,
        globalLoading: true,
      });
    }

    // ============================================
    // Most Visited Restaurants
    // ============================================

    // Load only if there is no data already
    if (this.restaurantsService.topVisits().length === 0) {
      this.restaurantsService.loadTopVisits({
        pageNumber: 1,
        pageSize: 10,
        globalLoading: true,
      });
    }

    // ============================================
    // Top Rated Restaurants
    // ============================================

    // Load only if there is no data already
    if (this.restaurantsService.topRates().length === 0) {
      this.restaurantsService.loadTopRates({
        pageNumber: 1,
        pageSize: 10,
        globalLoading: true,
      });
    }

    // ============================================
    // Nearest Restaurants
    // ============================================

    // Load nearest restaurants only if there is no data already
    if (this.restaurantsService.nearestRestaurants().length === 0) {
      try {
        const location =
          await this.locationService.getSmartLocation();


        if (
          location.lat === null ||
          location.lng === null
        ) {
          console.warn(
            'Could not get valid coordinates for nearest restaurants',
          );

          return;
        }

        this.restaurantsService.loadNearestRestaurants({
          pageNumber: 1,
          pageSize: 10,
          globalLoading: false,
          extraParams: {
            lat: location.lat,
            lon: location.lng,
          },
        });
      } catch (error) {
        console.warn(
          'Could not get location for nearest restaurants:',
          error,
        );
      }
    }
  }
}
