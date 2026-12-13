import { Component, computed, inject, input, ChangeDetectionStrategy } from '@angular/core';
import { environment } from '../../../../core/environments/environment';
import { FILES_ORIGIN } from '../../../../core/constants/files.constants';
import { RouterLink } from '@angular/router';
import { RestaurantMenuProduct } from '../../models/restaurant-menu-product.model';
import { FavoritesService } from '../../../favorites/favorites.service';
import { AddToCartButtonComponent } from '../../../shared/components/add-to-cart-button/add-to-cart-button.component';
import { AddToCartProduct } from '../../../shared/models/add-to-cart-product.model';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, AddToCartButtonComponent],
  selector: 'app-restaurant-menu-item-card',
  styleUrl: './restaurant-menu-item-card.component.css',
  templateUrl: './restaurant-menu-item-card.component.html',
})
export class RestaurantMenuItemCardComponent {
  private readonly _favoritesService = inject(FavoritesService);

  readonly item = input.required<RestaurantMenuProduct>();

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
      additions: p.additions ?? [],
      detailsState: p,
    };
  });

  readonly isFavorite = computed(() => this._favoritesService.isFavorite(this.item().id));

  toggleFavorite(): void {
    this._favoritesService.toggleFavorite(this.item().id, this.item());
  }
}
