import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MenuProductsService } from './menu-products.service';
import { DashboardService } from '../../../dashboard/dashboard.service';
import { MenuProduct } from '../../models/menu-product.model';
import { MenuSubCategoriesService } from '../menu-sub-categories-page/menu-sub-categories.service';
import { MenusService } from '../../menus.service';
import { ToastService } from '../../../../../core/services/toast.service';
import { ProductOfferModalComponent } from '../product-offer-modal/product-offer-modal.component';

@Component({
  selector: 'app-menu-products-page',
  standalone: true,
  imports: [CommonModule, RouterLink, ProductOfferModalComponent],
  templateUrl: './menu-products-page.component.html',
  styleUrl: './menu-products-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuProductsPageComponent implements OnInit {
  protected readonly productsService = inject(MenuProductsService);
  protected readonly dashboardService = inject(DashboardService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly subCategoriesService = inject(MenuSubCategoriesService);
  private readonly menusService = inject(MenusService);

  // Core Signals
  readonly products = this.productsService.products;
  readonly itemsCount = this.productsService.itemsCount;
  readonly isLoading = this.productsService.isLoading;
  readonly errorMessage = this.productsService.errorMessage;

  // Route / Context state
  readonly menuCategoryId = signal<number>(1);
  readonly menuSubCategoryId = signal<number>(1);
  readonly subCategoryTitle = signal<string>('الأقسام الفرعية');
  readonly categoryTitle = signal<string>('جميع الأقسام');

  /** Product in the «خصم» dialog (null = closed). */
  readonly offerProduct = signal<MenuProduct | null>(null);
  /** Product whose «⋮» menu is open (null = none). */
  readonly openMenuId = signal<number | null>(null);
  /** Product whose visibility is being saved (null = none). */
  readonly togglingId = signal<number | null>(null);

  readonly restaurantName = computed<string>(() => {
    const data = this.dashboardService.dashboardData();
    return data?.restaurant?.name || '';
  });

  ngOnInit(): void {
    // Reload when the restaurant is missing (e.g. right after creating it).
    if (!this.dashboardService.dashboardData()?.restaurant?.id) {
      this.dashboardService.loadDashboard();
    }

    // Read route params and queryParams
    this.route.queryParamMap.subscribe((qParams) => {
      const catId = Number(qParams.get('menuCategoryId') || qParams.get('MenuCategoryId') || 1);
      const subCatId = Number(
        qParams.get('menuSubCategoryId') ||
          qParams.get('MenuSubCategoryId') ||
          this.route.snapshot.paramMap.get('id') ||
          1,
      );
      this.menuCategoryId.set(catId);
      this.menuSubCategoryId.set(subCatId);

      // Names are not in the URL: take them from the category lists already loaded
      // (the first product's names replace them once the list arrives).
      const sub = this.subCategoriesService.subCategories().find((s) => s.id === subCatId);
      const cat = this.menusService.mainCategories().find((c) => c.id === catId);
      const subName = sub?.menuSubCategoryName || sub?.name;
      const catName = cat?.menuMainCategoryName || cat?.name;
      if (subName) this.subCategoryTitle.set(subName);
      if (catName) this.categoryTitle.set(catName);

      this.loadProducts();
    });
  }

  loadProducts(): void {
    this.productsService.getProducts(this.menuCategoryId(), this.menuSubCategoryId()).subscribe({
      next: (items) => {
        if (items.length > 0) {
          const first = items[0];
          if (first.menuSubCategoryName) {
            this.subCategoryTitle.set(first.menuSubCategoryName);
          }
          if (first.menuCategoryName) {
            this.categoryTitle.set(first.menuCategoryName);
          }
        }
      },
    });
  }

  resolveImageUrl(url: string | null | undefined): string {
    return this.productsService.resolveImageUrl(url);
  }

  goBack(): void {
    this.router.navigate(['/dashboard/menu/subcategories'], {
      queryParams: {
        menuCategoryId: this.menuCategoryId(),
      },
    });
  }

  formatPrice(price: number): string {
    return Number(price).toFixed(2).replace(/\.00$/, '');
  }

  isHidden(prod: MenuProduct): boolean {
    return !!(prod.isHidden || prod.productIsHidden);
  }

  /** Card «⋮» menu (one open at a time). */
  toggleActionsMenu(id: number): void {
    this.openMenuId.update((current) => (current === id ? null : id));
  }

  openOffer(prod: MenuProduct): void {
    this.openMenuId.set(null);
    this.offerProduct.set(prod);
  }

  toggleVisibility(prod: MenuProduct): void {
    if (this.togglingId() !== null) return;
    const willHide = !this.isHidden(prod);
    this.togglingId.set(prod.id);
    this.productsService.toggleProductHidden(prod).subscribe({
      next: () => {
        this.togglingId.set(null);
        this.toast.success(willHide ? 'تم إخفاء الصنف' : 'تم إظهار الصنف');
      },
      error: () => {
        this.togglingId.set(null);
        this.toast.error('تعذر تغيير حالة ظهور الصنف، حاول مرة أخرى');
      },
    });
  }
}
