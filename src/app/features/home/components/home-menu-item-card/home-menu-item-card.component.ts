import { Component, computed, inject, input, ChangeDetectionStrategy } from '@angular/core';
import { environment } from '../../../../core/environments/environment';
import { RouterLink } from '@angular/router';
import { MenuItem } from '../../../menu-items/models/menu-item.model';
import { FavoritesService } from '../../../favorites/favorites.service';
import { FILES_ORIGIN } from '../../../../core/constants/files.constants';
import { AddToCartButtonComponent } from '../../../shared/components/add-to-cart-button/add-to-cart-button.component';
import { AddToCartProduct } from '../../../shared/models/add-to-cart-product.model';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, AddToCartButtonComponent],
  selector: 'app-home-menu-item-card',
  styleUrl: './home-menu-item-card.component.css',
  templateUrl: './home-menu-item-card.component.html',
})
export class HomeMenuItemCardComponent {
  private readonly favoritesService = inject(FavoritesService);

  readonly menuItem = input.required<MenuItem>();
  readonly filesUrl = environment.filesUrl;
  readonly Math = Math;

  getItemImageUrl(photoURL: string | null | undefined): string {
    if (!photoURL) {
      return '/images/default-meal.webp';
    }
    if (photoURL.startsWith('http')) {
      return photoURL;
    }
    const cleanPath = photoURL.startsWith('/') ? photoURL : `/${photoURL}`;
    const serverHost = FILES_ORIGIN;

    if (cleanPath.startsWith('/DefaultImages') || cleanPath.startsWith('/UploadedFiles')) {
      return `${serverHost}${encodeURI(cleanPath)}`;
    }
    return `${environment.filesUrl}${encodeURI(cleanPath)}`;
  }

  readonly itemId = computed(() => {
    const item = this.menuItem() as any;
    return item.id ?? item.menuProductId ?? item.mostrequestesId ?? item.productId ?? item.menuId;
  });

  readonly isFavorite = computed(() => {
    return this.favoritesService.isFavorite(this.itemId());
  });

  /** Data for the add-to-cart button / size sheet. */
  readonly cartProduct = computed<AddToCartProduct>(() => {
    const item = this.menuItem();
    return {
      id: Number(this.itemId()) || 0,
      serial: item.serial ?? '',
      name: item.productName,
      photoUrl: this.getItemImageUrl(item.photoURL),
      price: item.price ?? 0,
      sizes: item.details ?? [],
      additions: item.additions ?? [],
      detailsState: item,
    };
  });

  toggleFavorite(): void {
    this.favoritesService.toggleFavorite(this.itemId(), this.menuItem());
  }
}
