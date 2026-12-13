import {
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { environment } from '../../../../core/environments/environment';
import { ResuaurantProfileService } from '../../services/resuaurant-profile.service';
import { RestaurantMenuItemCardComponent } from '../restaurant-menu-item-card/restaurant-menu-item-card.component';
import { RestaurantCategoriesComponent } from '../restaurant-categories/restaurant-categories.component';
import { RestaurantRatingsComponent } from '../restaurant-ratings/restaurant-ratings.component';
import { DecimalPipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { RestaurantDetails } from '../../models/restaurant-details.model';
import { RestaurantMenuCategory } from '../../models/restaurant-menu-category.model';
import { RestaurantMenuProduct } from '../../models/restaurant-menu-product.model';
import { RestaurantMenuSubCategory } from '../../models/restaurant-menu-sub-category.model';

import { AddRatingModalComponent } from '../add-rating-modal/add-rating-modal.component';
import { RestaurantGalleryComponent } from '../restaurant-gallery/restaurant-gallery.component';
import { StatItem } from '../../models/stat-item.model';
import { DisplayMenuItem } from '../../models/display-menu-item.model';
import { SubscriptionsService } from '../../../subscriptions/subscriptions.service';
import { isValidMenuId } from '../../utils/restaurant-menu-id';
import { ToastService } from '../../../../core/services/toast.service';
import { UserDataService } from '../../../../core/services/userData.service';
import { Router } from '@angular/router';
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-restaurant-details',
  standalone: true,
  imports: [
    RestaurantMenuItemCardComponent,
    RestaurantCategoriesComponent,
    RestaurantRatingsComponent,
    DecimalPipe,
    AddRatingModalComponent,
    RestaurantGalleryComponent,
  ],
  templateUrl: './restaurant-details.component.html',
  styleUrl: './restaurant-details.component.css',
})
export class RestaurantDetailsComponent {
  isAddedToCart() {
    throw new Error('Method not implemented.');
  }
  readonly filesUrl = environment.filesUrl;
  readonly selectedCategory = signal<number | null>(null);
  readonly selectedSubCategory = signal<number | null>(null);
  readonly activeTab = signal<'menu' | 'images' | 'reviews' | 'most-ordered'>('menu');
  readonly restaurantData = signal<RestaurantDetails | null>(null);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly isAddRatingModalOpen = signal(false);

  /** الأكثر طلباً — loaded the first time the tab opens (null = not loaded yet). */
  readonly popularProducts = signal<RestaurantMenuProduct[] | null>(null);
  readonly isPopularLoading = signal(false);
  readonly popularError = signal<string | null>(null);
  private _popularRequest?: Subscription;
  private readonly _cleanup = inject(DestroyRef).onDestroy(() =>
    this._popularRequest?.unsubscribe(),
  );

  readonly currentSubCategories = computed<RestaurantMenuSubCategory[]>(() => {
    const selectedCategory = this.selectedCategory();
    const details = this.restaurantData()?.details ?? [];

    if (selectedCategory === null) {
      return [];
    }

    const category = details.find((c) => c.id === selectedCategory);
    return category?.subCategories ?? [];
  });

  readonly selectedCategoryData = computed<RestaurantMenuCategory | null>(() => {
    const selectedCategory = this.selectedCategory();
    if (selectedCategory === null) {
      return null;
    }
    const details = this.restaurantData()?.details ?? [];
    return details.find((c) => c.id === selectedCategory) ?? null;
  });

  private readonly restaurantProfileService = inject(ResuaurantProfileService);
  private readonly route = inject(ActivatedRoute);
  private readonly _subscriptions = inject(SubscriptionsService);
  private readonly _toast = inject(ToastService);
  private readonly _userData = inject(UserDataService);
  private readonly _router = inject(Router);

  // ---------- Subscription (اشترك / إلغاء الاشتراك) ----------
  readonly isSubscribed = computed(() => {
    return this._subscriptions.isSubscribed(this.restaurantData()?.main?.id);
  });
  readonly isSubscribing = signal(false);

  toggleSubscription(): void {
    const id = this.restaurantData()?.main?.id;
    if (!isValidMenuId(id) || this.isSubscribing()) return;
    if (!this._userData.getToken()) {
      this._router.navigate(['/login']);
      return;
    }
    const wasSubscribed = this.isSubscribed();
    this.isSubscribing.set(true);
    const request = wasSubscribed
      ? this._subscriptions.unsubscribe(id)
      : this._subscriptions.subscribe(id);
    request.subscribe({
      next: () => {
        this.isSubscribing.set(false);
        this._toast.success(wasSubscribed ? 'تم إلغاء الاشتراك' : 'تم الاشتراك في المطعم');
      },
      error: (err) => {
        console.error('Subscription toggle failed:', err);
        this.isSubscribing.set(false);
        this._toast.error(wasSubscribed ? 'تعذر إلغاء الاشتراك' : 'تعذر الاشتراك في المطعم');
      },
    });
  }

  readonly stats = computed<StatItem[]>(() => {
    const main = this.restaurantData()?.main;
    if (!main) {
      return [];
    }

    return [
      {
        icon: 'fa-regular fa-clock',
        label: 'ساعات العمل',
        value: `${main.fromTime} - ${main.toTime}`,
      },
      {
        icon: 'fa-solid fa-users',
        label: 'عدد الزيارات',
        value: `${main.visitsCount}`,
      },
      {
        icon: 'fa-solid fa-location-dot',
        label: 'الموقع',
        value: `${main.city_Ar}، ${main.government_Ar}`,
      },
      {
        icon: 'fa-solid fa-utensils',
        label: 'التصنيف',
        value: main.field_Ar,
      },
      {
        icon: 'fa-solid fa-truck-fast',
        label: 'شروط الطلب',
        value: main.orderConditions_Ar,
      },
    ];
  });

  readonly menuItems = computed<DisplayMenuItem[]>(() => {
    const selectedCategory = this.selectedCategory();
    const selectedSubCategory = this.selectedSubCategory();

    let categoriesToProcess = this.restaurantData()?.details ?? [];
    if (selectedCategory !== null) {
      categoriesToProcess = categoriesToProcess.filter((c) => c.id === selectedCategory);
    }

    return categoriesToProcess.flatMap((category) =>
      category.subCategories
        .filter((sub) => selectedSubCategory === null || sub.id === selectedSubCategory)
        .flatMap((subCategory) =>
          subCategory.menuProducts
            .filter((product) => !product.isHidden)
            .map((product) => ({
              product,
              categoryName: category.name,
              subCategoryName: subCategory.name,
            })),
        ),
    );
  });

  ngOnInit(): void {
    // Know whether this restaurant is already subscribed (list loaded once per session).
    this._subscriptions.ensureLoaded();
    this.route.paramMap.subscribe((params) => {
      const serial = params.get('serial');
      if (!serial) {
        this.errorMessage.set('تعذر تحديد المطعم.');
        this.isLoading.set(false);
        return;
      }

      this.loadDetails(serial);
    });
  }

  openTab(tab: 'menu' | 'images' | 'reviews' | 'most-ordered'): void {
    this.activeTab.set(tab);
    if (tab === 'most-ordered' && this.popularProducts() === null && !this.isPopularLoading()) {
      this.loadPopularProducts();
    }
  }

  loadPopularProducts(): void {
    const serial = this.restaurantData()?.main?.serial;
    if (!serial) return;

    this._popularRequest?.unsubscribe();
    this.isPopularLoading.set(true);
    this.popularError.set(null);

    this._popularRequest = this.restaurantProfileService.GetMostPopularProducts(serial).subscribe({
      next: (products) => {
        this.popularProducts.set(products);
        this.isPopularLoading.set(false);
      },
      error: (error: unknown) => {
        console.error('Failed to load most popular products:', error);
        this.popularError.set('تعذر تحميل الأكثر طلباً. يرجى المحاولة مرة أخرى.');
        this.isPopularLoading.set(false);
      },
    });
  }

  selectCategory(categoryId: number | null): void {
    this.selectedCategory.set(categoryId);
    this.selectedSubCategory.set(null);
  }

  selectSubCategory(subCategoryId: number | null): void {
    this.selectedSubCategory.set(subCategoryId);
  }

  private loadDetails(serial: string): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    // A new restaurant: drop the previous one's popular products.
    this._popularRequest?.unsubscribe();
    this.popularProducts.set(null);
    this.isPopularLoading.set(false);
    this.popularError.set(null);

    this.restaurantProfileService.GetRestaurantDetails(serial).subscribe({
      next: (response) => {
        this.restaurantData.set(response);
        this.selectedCategory.set(null);
        this.selectedSubCategory.set(null);
        this.isLoading.set(false);
        if (this.activeTab() === 'most-ordered') this.loadPopularProducts();
      },
      error: (error: unknown) => {
        console.error('حدث خطأ أثناء تحميل تفاصيل المطعم:', error);
        this.errorMessage.set('تعذر تحميل بيانات المطعم. يرجى المحاولة مرة أخرى.');
        this.isLoading.set(false);
      },
    });
  }

  submitReview(review: { rating: number; comment: string }): void {
    const serial = this.restaurantData()?.main?.serial;
    if (!serial) return;

    this.restaurantProfileService
      .AddRate({
        serial,
        rate: review.rating,
        comment: review.comment,
      })
      .subscribe({
        next: () => {
          this.isAddRatingModalOpen.set(false);
        },
        error: (err) => {
          console.error('Failed to add rating', err);
        },
      });
  }
}
