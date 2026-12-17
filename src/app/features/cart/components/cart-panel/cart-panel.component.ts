import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  output,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';

import { CustomerDrawerService } from '../../../../core/services/customer-drawer.service';
import { FILES_ORIGIN } from '../../../../core/constants/files.constants';
import { environment } from '../../../../core/environments/environment';
import { ToastService } from '../../../../core/services/toast.service';
import { CartService } from '../../cart.service';
import { AddCartItem } from '../../models/add-cart-item.model';
import { toCartAdditions } from '../../utils/cart-additions';
import { CartMenuItem } from '../../models/cart-menu-item.model';
import { RestaurantCartGroup } from '../../models/restaurant-cart-group.model';
import { isRestaurantStatusOpen } from '../../../../shared/utils/restaurant-open-status';

/** Cart content of the customer side drawer: items grouped by restaurant + checkout. */
@Component({
  selector: 'app-cart-panel',
  imports: [DecimalPipe],
  templateUrl: './cart-panel.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPanelComponent implements OnInit {
  private readonly _cartService = inject(CartService);
  private readonly _toastService = inject(ToastService);
  private readonly _router = inject(Router);
  private readonly _drawer = inject(CustomerDrawerService);

  readonly filesUrl = environment.filesUrl;

  readonly cartItems = this._cartService.cartItems;
  readonly cartCount = this._cartService.cartCount;
  readonly isLoading = this._cartService.isLoading;

  /** Orders the given restaurant only, or the whole cart when null. */
  readonly checkout = output<RestaurantCartGroup | null>();

  /** Items grouped by restaurant menu (each group can be ordered on its own). */
  readonly groupedItems = computed<RestaurantCartGroup[]>(() => {
    const map = new Map<number | string, CartMenuItem[]>();
    for (const item of this.cartItems()) {
      const key = item.menuId || item.clientName?.trim() || 'المطعم';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    return [...map.values()].map((items) => ({
      menuId: items[0].menuId,
      clientName: items[0].clientName?.trim() || 'المطعم',
      serial: items[0].serial || '',
      items,
      subtotal: items.reduce((acc, item) => acc + (item.total ?? 0), 0),
      isOpen: isRestaurantStatusOpen(items[0], true),
    }));
  });

  /** «اطلب من كل المطاعم» is blocked while any restaurant in the cart is closed. */
  readonly hasClosedRestaurant = computed(() => this.groupedItems().some((g) => !g.isOpen));

  readonly grandTotal = computed<number>(() =>
    this.cartItems().reduce((acc, item) => acc + (item.total ?? 0), 0),
  );

  closeDrawer(): void {
    this._drawer.close();
  }

  ngOnInit(): void {
    this._cartService.GetCartsByUserId().subscribe({ error: () => {} });
  }

  checkoutAll(): void {
    if (this.cartItems().length === 0) return;
    const closed = this.groupedItems().find((g) => !g.isOpen);
    if (closed) {
      this._toastService.error(`${closed.clientName}: المطعم مغلق حالياً`);
      return;
    }
    this.checkout.emit(null);
  }

  checkoutRestaurant(group: RestaurantCartGroup): void {
    if (!group.menuId || group.items.length === 0) return;
    if (!group.isOpen) {
      this._toastService.error('المطعم مغلق حالياً');
      return;
    }
    this.checkout.emit(group);
  }

  changeQuantity(item: CartMenuItem, delta: number): void {
    const newQty = item.quantity + delta;
    if (newQty <= 0) {
      this.removeItem(item);
      return;
    }
    // Lines are matched by id: the same product can sit on two lines with different additions.
    const isMatch = (it: CartMenuItem): boolean =>
      it === item ||
      (!!it.id && !!item.id
        ? it.id === item.id
        : it.productId === item.productId && it.productPriceId === item.productPriceId);

    // Always send the FULL cart so the API doesn't wipe the other items.
    const payload: AddCartItem[] = this.cartItems().map((it) => ({
      id: it.id ?? 0,
      productId: it.productId,
      productPriceId: it.productPriceId ?? null,
      quantity: isMatch(it) ? newQty : it.quantity,
      serial: it.serial ?? '',
      additions: toCartAdditions(it.additions),
    }));

    this._cartService.AddItemsAndRefreshCart(payload).subscribe({
      next: () => {
        const action = delta > 0 ? 'زيادة' : 'تقليل';
        this._toastService.success(`تم ${action} كمية "${item.productName}" إلى ${newQty}`);
      },
      error: (err) => {
        console.error('Error changing cart quantity:', err);
        this._toastService.error('تعذر تحديث الكمية، يرجى المحاولة لاحقاً');
      },
    });
  }

  removeItem(item: CartMenuItem): void {
    this._cartService.removeItem(item.id).subscribe({
      next: () => this._toastService.success(`تم حذف "${item.productName}" من السلة`),
      error: (err) => {
        console.error('Error removing item from cart:', err);
        this._toastService.error('تعذر حذف المنتج من السلة، يرجى المحاولة لاحقاً');
      },
    });
  }

  goToProduct(productId: number | undefined): void {
    if (!productId) return;
    this._router.navigate(['/menu-items', productId]);
  }

  goToRestaurants(): void {
    this._router.navigate(['/restaurants']);
  }

  getItemImageUrl(photoURL: string | null): string {
    if (!photoURL) return '/images/default-meal.webp';
    if (photoURL.startsWith('http')) return photoURL;
    const cleanPath = photoURL.startsWith('/') ? photoURL : `/${photoURL}`;
    if (cleanPath.startsWith('/DefaultImages') || cleanPath.startsWith('/UploadedFiles')) {
      return `${FILES_ORIGIN}${encodeURI(cleanPath)}`;
    }
    return `${this.filesUrl}${encodeURI(cleanPath)}`;
  }

  handleImageError(event: Event, item: CartMenuItem): void {
    const img = event.target as HTMLImageElement;
    if (!img) return;

    const photo = item.photoURL;
    if (photo && !img.dataset['retried']) {
      img.dataset['retried'] = 'true';
      const cleanPath = photo.startsWith('/') ? photo : `/${photo}`;
      if (!img.src.includes('/UploadedFiles/')) {
        img.src = `${this.filesUrl}${encodeURI(cleanPath)}`;
        return;
      }
    }
    img.src = '/images/default-meal.webp';
  }
}
