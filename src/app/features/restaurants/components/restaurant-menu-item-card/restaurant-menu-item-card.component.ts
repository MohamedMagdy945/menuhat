import { Component, computed, inject, input, signal, ChangeDetectionStrategy } from '@angular/core';
import { environment } from '../../../../core/environments/environment';
import { FILES_ORIGIN } from '../../../../core/constants/files.constants';
import { RouterLink } from '@angular/router';
import { RestaurantMenuProduct } from '../../models/restaurant-menu-product.model';
import { CartService } from '../../../cart/cart.service';
import { FavoritesService } from '../../../favorites/favorites.service';
import { ToastService } from '../../../../core/services/toast.service';
import { AddToCartSheetComponent } from '../../../shared/components/add-to-cart-sheet/add-to-cart-sheet.component';
import { AddToCartProduct } from '../../../shared/models/add-to-cart-product.model';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, AddToCartSheetComponent],
  selector: 'app-restaurant-menu-item-card',
  styleUrl: './restaurant-menu-item-card.component.css',
  templateUrl: './restaurant-menu-item-card.component.html',
})
export class RestaurantMenuItemCardComponent {
  private readonly _cartService = inject(CartService);
  private readonly _favoritesService = inject(FavoritesService);
  private readonly _toast = inject(ToastService);

  readonly item = input.required<RestaurantMenuProduct>();
  readonly isAddingToCart = signal(false);

  /** Same rules as the home card: absolute URLs as-is, /UploadedFiles & /DefaultImages from FILES_ORIGIN. */
  readonly imageUrl = computed(() => {
    const photoURL = this.item().photoURL;
    if (!photoURL) return '/images/default-meal.webp';
    if (photoURL.startsWith('http')) return photoURL;

    const cleanPath = photoURL.startsWith('/') ? photoURL : `/${photoURL}`;
    if (cleanPath.startsWith('/DefaultImages') || cleanPath.startsWith('/UploadedFiles')) {
      return `${FILES_ORIGIN}${encodeURI(cleanPath)}`;
    }
    return `${environment.filesUrl}${encodeURI(cleanPath)}`;
  });

  readonly discountPercent = computed(() => {
    const { price, oldPrice, discountPercentage } = this.item();
    if (!(oldPrice > price)) return 0;
    return discountPercentage || Math.round(((oldPrice - price) / (oldPrice || 1)) * 100);
  });
  readonly _addedManually = signal(false);
  readonly isSheetOpen = signal(false);

  readonly sizes = computed(() => this.item().details ?? []);
  readonly hasSizes = computed(() => this.sizes().length > 0);

  /** Card price: the lowest size price ("يبدأ من") when the product has sizes. */
  readonly displayPrice = computed(() =>
    this.hasSizes() ? Math.min(...this.sizes().map((s) => s.price ?? 0)) : (this.item().price ?? 0),
  );

  /** Data for the add-to-cart sheet (sizes, quantity, total). */
  readonly sheetProduct = computed<AddToCartProduct>(() => {
    const p = this.item();
    return {
      id: p.id,
      serial: p.serial,
      name: p.productName,
      photoUrl: this.imageUrl(),
      price: p.price ?? 0,
      sizes: this.sizes(),
      detailsState: p,
    };
  });

  readonly isFavorite = computed(() => this._favoritesService.isFavorite(this.item().id));

  // true if this product (any size) is already in the cart OR was just added here
  readonly isAddedToCart = computed(
    () =>
      this._addedManually() ||
      this._cartService.cartItems().some((it) => it.productId === this.item().id),
  );

  toggleFavorite(): void {
    this._favoritesService.toggleFavorite(this.item().id, this.item());
  }

  /** Products with sizes open the sheet to pick one; single-price products are added directly. */
  addToCart(): void {
    // Not logged in → warning toast, and the size sheet doesn't open.
    if (!this._cartService.ensureCanAddToCart()) return;
    if (this.hasSizes()) {
      this.isSheetOpen.set(true);
      return;
    }
    if (this.isAddingToCart()) return;

    const product = this.item();
    const wasAlreadyAdded = this.isAddedToCart();
    this.isAddingToCart.set(true);

    this._cartService
      .addItem({
        productId: product.id,
        productPriceId: null, // no sizes → main price, productPriceId null
        quantity: 1,
        serial: product.serial,
        price: product.price ?? 0,
      })
      .subscribe({
        next: () => {
          this.isAddingToCart.set(false);
          this._addedManually.set(true);
          this._toast.success(
            wasAlreadyAdded
              ? `تمت زيادة كمية "${product.productName}" في السلة`
              : `تمت إضافة "${product.productName}" إلى السلة بنجاح`,
          );
        },
        error: (err) => {
          console.error('Error adding item to cart:', err);
          this.isAddingToCart.set(false);
          this._toast.error('تعذر إضافة الوجبة إلى السلة، يرجى المحاولة لاحقاً');
        },
      });
  }
}
