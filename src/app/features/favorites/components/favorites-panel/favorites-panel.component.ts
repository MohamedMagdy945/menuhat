import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';

import { CustomerDrawerService } from '../../../../core/services/customer-drawer.service';
import { ToastService } from '../../../../core/services/toast.service';
import { resolveImageUrl } from '../../../../shared/utils/resolve-image-url';
import { CartService } from '../../../cart/cart.service';
import { AddToCartSheetComponent } from '../../../shared/components/add-to-cart-sheet/add-to-cart-sheet.component';
import { AddToCartProduct } from '../../../shared/models/add-to-cart-product.model';
import { FavoritesService } from '../../favorites.service';
import { FavoriteProduct } from '../../models/favorite-product.model';
import { favoritePrice } from '../../utils/favorite-pricing';

/** Favorites content of the customer side drawer. */
@Component({
  selector: 'app-favorites-panel',
  imports: [DecimalPipe, AddToCartSheetComponent],
  templateUrl: './favorites-panel.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoritesPanelComponent implements OnInit {
  private readonly _favorites = inject(FavoritesService);
  private readonly _cart = inject(CartService);
  private readonly _toast = inject(ToastService);
  private readonly _router = inject(Router);
  private readonly _drawer = inject(CustomerDrawerService);

  readonly favorites = this._favorites.favorites;
  readonly favoritesCount = computed(() => this.favorites().length);
  readonly isLoading = this._favorites.isLoading;

  /** Ids of products whose add-to-cart request is running. */
  private readonly _adding = signal<ReadonlySet<number>>(new Set());
  /** Product shown in the size sheet; null = sheet closed. */
  readonly sheetProduct = signal<AddToCartProduct | null>(null);

  closeDrawer(): void {
    this._drawer.close();
  }

  ngOnInit(): void {
    // Retry when opening after a failed or empty load.
    if (this.favorites().length === 0) this._favorites.loadFavorites();
  }

  goToProduct(productId: number): void {
    this._router.navigate(['/menu-items', productId]);
  }

  goToRestaurants(): void {
    this._router.navigate(['/restaurants']);
  }

  isAdding(item: FavoriteProduct): boolean {
    return this._adding().has(item.id);
  }

  /** True when this product (any size) is already in the cart. */
  isInCart(item: FavoriteProduct): boolean {
    return this._cart.cartItems().some((it) => it.productId === item.id);
  }

  /** Products with sizes or additions open the sheet; plain single-price products are added directly. */
  addToCart(item: FavoriteProduct): void {
    if (!this._cart.ensureCanAddToCart() || this.isAdding(item)) return;

    const sizes = item.details ?? [];
    const additions = item.additions ?? [];
    if (sizes.length > 0 || additions.length > 0) {
      this.sheetProduct.set({
        id: item.id,
        serial: item.serial ?? '',
        name: item.productName,
        photoUrl: this.getItemImageUrl(item.photoURL),
        price: item.price ?? 0,
        sizes: sizes.map((size) => ({ ...size, title: size.title ?? '' })),
        additions,
      });
      return;
    }

    const wasInCart = this.isInCart(item);
    this._setAdding(item.id, true);
    this._cart
      .addItem({
        productId: item.id,
        productPriceId: null, // no sizes → main price
        quantity: 1,
        serial: item.serial ?? '',
        price: item.price ?? 0,
      })
      .subscribe({
        next: () => {
          this._setAdding(item.id, false);
          this._toast.success(
            wasInCart
              ? `تمت زيادة كمية "${item.productName}" في السلة`
              : `تمت إضافة "${item.productName}" إلى السلة بنجاح`,
          );
        },
        error: (err) => {
          console.error('Error adding favorite to cart:', err);
          this._setAdding(item.id, false);
          this._toast.error('تعذر إضافة الوجبة إلى السلة، يرجى المحاولة لاحقاً');
        },
      });
  }

  private _setAdding(id: number, adding: boolean): void {
    this._adding.update((ids) => {
      const next = new Set(ids);
      if (adding) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  removeFavorite(item: FavoriteProduct): void {
    this._favorites.toggleFavorite(item.id, item);
  }

  isPending(item: FavoriteProduct): boolean {
    return this._favorites.isPending(item.id);
  }

  getItemPrice(item: FavoriteProduct): number {
    return favoritePrice(item);
  }

  getItemImageUrl(photoURL: string | null): string {
    return resolveImageUrl(photoURL, '/images/default-meal.webp');
  }
}
