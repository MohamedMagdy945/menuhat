import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../../../core/services/toast.service';
import { LoadingButtonComponent } from '../../../../shared/components/loading-button/loading-button.component';
import { CartService } from '../../../cart/cart.service';
import { AddToCartProduct } from '../../models/add-to-cart-product.model';

/** Must match the leave animation duration in add-to-cart-sheet.component.css. */
const LEAVE_MS = 180;

/**
 * Add-to-cart bottom sheet (dialog on desktop): pick a size, set the quantity, see the total and
 * add to the cart (with a toast). Keep it in the template and drive it with `[open]`.
 * Emits `added` after a successful add and `closed` whenever it should close.
 */
@Component({
  selector: 'app-add-to-cart-sheet',
  imports: [DecimalPipe, RouterLink, LoadingButtonComponent],
  templateUrl: './add-to-cart-sheet.component.html',
  styleUrl: './add-to-cart-sheet.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'close()' },
})
export class AddToCartSheetComponent {
  private readonly _cartService = inject(CartService);
  private readonly _toast = inject(ToastService);

  readonly open = input(false);
  readonly product = input<AddToCartProduct | null>(null);

  readonly added = output<void>();
  readonly closed = output<void>();

  /** In the DOM (stays true while the leave animation runs). */
  readonly rendered = signal(false);
  readonly closing = signal(false);
  readonly isAdding = signal(false);

  /** Product shown — frozen while closing so the sheet doesn't go blank. */
  readonly shown = linkedSignal<AddToCartProduct | null, AddToCartProduct | null>({
    source: () => (this.open() ? this.product() : null),
    computation: (source, previous) => source ?? previous?.value ?? null,
  });

  /** Default: the cheapest size (the "يبدأ من" price on the card). */
  readonly selectedSizeId = linkedSignal<number | null>(() => {
    const sizes = this.shown()?.sizes ?? [];
    if (!sizes.length) return null;
    return sizes.reduce((min, s) => (s.price < min.price ? s : min), sizes[0]).id;
  });

  /** Resets to 1 for every product shown. */
  readonly quantity = linkedSignal<AddToCartProduct | null, number>({
    source: this.shown,
    computation: () => 1,
  });

  readonly selectedSize = computed(
    () => this.shown()?.sizes.find((s) => s.id === this.selectedSizeId()) ?? null,
  );
  readonly unitPrice = computed(() => this.selectedSize()?.price ?? this.shown()?.price ?? 0);
  readonly totalPrice = computed(() => this.unitPrice() * this.quantity());

  private _leaveTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => {
      const open = this.open();
      clearTimeout(this._leaveTimer);
      if (open) {
        this.closing.set(false);
        this.rendered.set(true);
      } else if (this.rendered()) {
        this.closing.set(true);
        this._leaveTimer = setTimeout(() => {
          this.rendered.set(false);
          this.closing.set(false);
        }, LEAVE_MS);
      }
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this._leaveTimer));
  }

  selectSize(id: number): void {
    this.selectedSizeId.set(id);
  }

  increment(): void {
    this.quantity.update((q) => q + 1);
  }

  decrement(): void {
    this.quantity.update((q) => Math.max(1, q - 1));
  }

  close(): void {
    if (this.open() && !this.closing() && !this.isAdding()) this.closed.emit();
  }

  addToCart(): void {
    const product = this.shown();
    if (!product || this.isAdding()) return;
    if (!this._cartService.ensureCanAddToCart()) return;

    const size = this.selectedSize();
    const quantity = this.quantity();
    this.isAdding.set(true);

    this._cartService
      .addItem({
        productId: product.id,
        productPriceId: size ? size.id : null,
        quantity,
        serial: product.serial,
        price: this.unitPrice(),
      })
      .subscribe({
        next: () => {
          this.isAdding.set(false);
          const name = `${product.name}${size?.title ? ` (${size.title})` : ''}`;
          this._toast.success(
            quantity > 1
              ? `تمت إضافة ${quantity} × "${name}" إلى السلة بنجاح`
              : `تمت إضافة "${name}" إلى السلة بنجاح`,
          );
          this.added.emit();
          this.closed.emit();
        },
        error: (err) => {
          console.error('Error adding item to cart:', err);
          this.isAdding.set(false);
          this._toast.error('تعذر إضافة الوجبة إلى السلة، يرجى المحاولة لاحقاً');
        },
      });
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith('/images/default-meal.png')) img.src = '/images/default-meal.png';
  }
}
