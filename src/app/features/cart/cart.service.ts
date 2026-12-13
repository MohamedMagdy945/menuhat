import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal, computed } from '@angular/core';
import { Observable, finalize, map, switchMap, tap } from 'rxjs';
import { environment } from '../../core/environments/environment';
import { ToastService } from '../../core/services/toast.service';
import { UserDataService } from '../../core/services/userData.service';
import { flattenCart, sameAdditions, toCartAdditions } from './utils/cart-additions';
import { AddCartItem } from './models/add-cart-item.model';
import { AddCartResponse } from './models/add-cart-response.model';
import { CartMenuItem } from './models/cart-menu-item.model';
import { CartMenuResponse } from './models/cart-menu-response.model';
import { CartRawResponse } from './models/cart-raw-response.model';

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private readonly _http = inject(HttpClient);
  private readonly _userData = inject(UserDataService);
  private readonly _toast = inject(ToastService);

  // Reactive state management
  readonly cartData = signal<CartMenuResponse | null>(null);
  readonly cartItems = computed<CartMenuItem[]>(() => this.cartData()?.result ?? []);
  readonly cartCount = computed<number>(() => this.cartData()?.totalCount ?? 0);
  readonly cartTotalPrice = computed<number>(() => this.cartData()?.totalPrice ?? 0);
  readonly isLoading = signal<boolean>(false);

  /**
   * Fetches user cart from the server.
   * Authentication is handled automatically via JWT Bearer interceptor.
   */
  GetCartsByUserId(): Observable<CartMenuResponse> {
    this.isLoading.set(true);
    return this._http.get<CartRawResponse>(`${environment.apiUrl}/CartMenus/GetCartsByUserId`).pipe(
      map(flattenCart),
      tap({
        next: (res) => this.cartData.set(res),
        error: (err) => console.error('Error fetching cart:', err),
      }),
      finalize(() => this.isLoading.set(false)),
    );
  }

  /** Sends the whole cart: [{ id, productId, productPriceId, quantity, additions, serial }]. */
  AddItemsToCart(items: AddCartItem[]): Observable<AddCartResponse> {
    const payload = items.map((it) => ({
      id: it.id ?? 0,
      productId: it.productId,
      productPriceId: it.productPriceId ?? null,
      quantity: it.quantity,
      additions: it.additions ?? [],
      serial: it.serial ?? '',
    }));
    return this._http.post<AddCartResponse>(
      `${environment.apiUrl}/CartMenus/AddItemsToCart`,
      payload,
    );
  }

  AddItemsAndRefreshCart(items: AddCartItem[]): Observable<CartMenuResponse> {
    return this.AddItemsToCart(items).pipe(switchMap(() => this.GetCartsByUserId()));
  }

  /**
   * Call before adding to the cart: returns false (and shows a warning toast) when the user is
   * not logged in — the cart endpoints need a token.
   */
  ensureCanAddToCart(): boolean {
    if (this._userData.isAuthenticated()) return true;
    this._toast.warning('يجب تسجيل الدخول أولاً لإضافة المنتجات إلى السلة');
    return false;
  }

  addItem(newItem: AddCartItem): Observable<CartMenuResponse> {
    const currentItems = this.cartItems();
    if (currentItems.length === 0 && !this.cartData()) {
      return this.GetCartsByUserId().pipe(
        switchMap((res) => {
          const fresh = res?.result || [];
          const payload = this._mergeItemIntoPayload(fresh, newItem);
          return this.AddItemsAndRefreshCart(payload);
        }),
      );
    }

    const payload = this._mergeItemIntoPayload(currentItems, newItem);
    return this.AddItemsAndRefreshCart(payload);
  }

  /**
   * Deletes a single cart item by its cart-item id (DELETE /CartMenus/{id}),
   * then refreshes the cart state.
   */
  removeItem(cartItemId: number): Observable<CartMenuResponse> {
    return this._http
      .delete(`${environment.apiUrl}/CartMenus/${cartItemId}`)
      .pipe(switchMap(() => this.GetCartsByUserId()));
  }

  /**
   * Whole-cart payload with `newItem` merged in. Same product + size + additions → quantity is
   * increased on that line; otherwise a new line (id 0) is appended.
   */
  private _mergeItemIntoPayload(existing: CartMenuItem[], newItem: AddCartItem): AddCartItem[] {
    const newAdditions = newItem.additions ?? [];
    const isMatching = (it: CartMenuItem) =>
      it.productId === newItem.productId &&
      ((!it.productPriceId && !newItem.productPriceId) ||
        it.productPriceId === newItem.productPriceId) &&
      sameAdditions(it.additions ?? [], newAdditions);

    const alreadyInCart = existing.some(isMatching);

    return [
      ...existing.map((it): AddCartItem => ({
        id: it.id ?? 0,
        productId: it.productId,
        productPriceId: it.productPriceId ?? null,
        quantity: isMatching(it) ? it.quantity + (newItem.quantity || 1) : it.quantity,
        serial: it.serial ?? '',
        additions: toCartAdditions(it.additions),
      })),
      ...(!alreadyInCart
        ? [
            {
              id: 0,
              productId: newItem.productId,
              productPriceId: newItem.productPriceId ?? null,
              quantity: newItem.quantity || 1,
              serial: newItem.serial ?? '',
              additions: newAdditions,
            },
          ]
        : []),
    ];
  }
}
