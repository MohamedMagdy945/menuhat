import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { CartService } from '../../../cart/cart.service';
import { ToastService } from '../../../../core/services/toast.service';
import { CartFlyService } from '../../../../core/services/cart-fly.service';
import { AddToCartSheetComponent } from '../add-to-cart-sheet/add-to-cart-sheet.component';
import { AddToCartProduct } from '../../models/add-to-cart-product.model';

/**
 * Round "+" add-to-cart button used by the product cards.
 * Products with sizes or additions open the sheet; plain single-price products are added directly.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-add-to-cart-button',
  imports: [AddToCartSheetComponent],
  templateUrl: './add-to-cart-button.component.html',
  host: { class: 'inline-flex shrink-0' },
})
export class AddToCartButtonComponent {
  private readonly _cartService = inject(CartService);
  private readonly _toast = inject(ToastService);
  private readonly _cartFly = inject(CartFlyService);
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly product = input.required<AddToCartProduct>();

  readonly isAdding = signal(false);
  readonly isSheetOpen = signal(false);
  readonly addedManually = signal(false);

  /** Sizes or additions to choose → open the sheet instead of adding directly. */
  readonly needsSheet = computed(
    () => this.product().sizes.length > 0 || (this.product().additions?.length ?? 0) > 0,
  );

  /** true if this product (any size) is already in the cart OR was just added here. */
  readonly isAdded = computed(
    () =>
      this.addedManually() ||
      this._cartService.cartItems().some((it) => it.productId === this.product().id),
  );

  /** Size sheet added the product: mark it and drop the ball into the cart. */
  onSheetAdded(): void {
    this.addedManually.set(true);
    this._cartFly.fly(this._host, this.product().photoUrl);
  }

  addToCart(): void {
    // Not logged in → warning toast, and the size sheet doesn't open.
    if (!this._cartService.ensureCanAddToCart()) return;
    if (this.needsSheet()) {
      this.isSheetOpen.set(true);
      return;
    }
    const product = this.product();
    if (this.isAdding() || !product.id) return;

    const wasAlreadyAdded = this.isAdded();
    this.isAdding.set(true);

    this._cartService
      .addItem({
        productId: product.id,
        productPriceId: null, // no sizes → main price, productPriceId null
        quantity: 1,
        serial: product.serial,
        price: product.price,
      })
      .subscribe({
        next: () => {
          this.isAdding.set(false);
          this.addedManually.set(true);
          this._cartFly.fly(this._host, this.product().photoUrl);
          this._toast.success(
            wasAlreadyAdded
              ? `تمت زيادة كمية "${product.name}" في السلة`
              : `تمت إضافة "${product.name}" إلى السلة بنجاح`,
          );
        },
        error: (err) => {
          console.error('Error adding item to cart:', err);
          this.isAdding.set(false);
          this._toast.error('تعذر إضافة الوجبة إلى السلة، يرجى المحاولة لاحقاً');
        },
      });
  }
}
