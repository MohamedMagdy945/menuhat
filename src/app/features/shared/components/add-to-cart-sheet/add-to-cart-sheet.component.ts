import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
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

/**
 * Add-to-cart bottom sheet (dialog on desktop): pick a size, set the quantity, see the total and
 * add to the cart (with a toast). Keep it in the template and drive it with `[open]`.
 * Emits `added` after a successful add and `closed` whenever it should close.
 */
@Component({
  selector: 'app-add-to-cart-sheet',
  imports: [DecimalPipe, RouterLink, LoadingButtonComponent],
  templateUrl: './add-to-cart-sheet.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'close()' },
})
export class AddToCartSheetComponent {
  private readonly _cartService = inject(CartService);
  private readonly _toast = inject(ToastService);

  constructor() {
    // Render at <body> level: product cards lift (transform) on hover, and a transformed
    // ancestor would turn this fixed overlay into one positioned/clipped inside the card.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => document.body.appendChild(host));
    inject(DestroyRef).onDestroy(() => host.remove());
  }

  readonly open = input(false);
  readonly product = input<AddToCartProduct | null>(null);

  readonly added = output<void>();
  readonly closed = output<void>();

  readonly isAdding = signal(false);

  /** Product shown — frozen once closed so the leaving sheet doesn't go blank. */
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
  /** Chosen additions (ids) — reset for every product shown. */
  readonly selectedAdditionIds = linkedSignal<AddToCartProduct | null, ReadonlySet<number>>({
    source: this.shown,
    computation: () => new Set<number>(),
  });

  readonly selectedAdditions = computed(() =>
    (this.shown()?.additions ?? []).filter((a) => this.selectedAdditionIds().has(a.id)),
  );
  readonly additionsPrice = computed(() =>
    this.selectedAdditions().reduce((sum, a) => sum + (a.price ?? 0), 0),
  );

  /** One unit: the size (or base) price + the chosen additions. */
  readonly unitPrice = computed(
    () => (this.selectedSize()?.price ?? this.shown()?.price ?? 0) + this.additionsPrice(),
  );
  readonly totalPrice = computed(() => this.unitPrice() * this.quantity());

  selectSize(id: number): void {
    this.selectedSizeId.set(id);
  }

  toggleAddition(id: number): void {
    this.selectedAdditionIds.update((ids) => {
      const next = new Set(ids);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  increment(): void {
    this.quantity.update((q) => q + 1);
  }

  decrement(): void {
    this.quantity.update((q) => Math.max(1, q - 1));
  }

  close(): void {
    if (this.open() && !this.isAdding()) this.closed.emit();
  }

  addToCart(): void {
    const product = this.shown();
    if (!product || this.isAdding()) return;
    if (!this._cartService.ensureCanAddToCart()) return;

    const size = this.selectedSize();
    const additions = this.selectedAdditions();
    const quantity = this.quantity();
    this.isAdding.set(true);

    this._cartService
      .addItem({
        productId: product.id,
        productPriceId: size ? size.id : null,
        quantity,
        serial: product.serial,
        price: this.unitPrice(),
        additions: additions.map((a) => ({ additionId: a.id, quantity: 1 })),
      })
      .subscribe({
        next: () => {
          this.isAdding.set(false);
          const extras = additions.length ? ` + ${additions.map((a) => a.name).join('، ')}` : '';
          const name = `${product.name}${size?.title ? ` (${size.title})` : ''}${extras}`;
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
    if (!img.src.endsWith('/images/default-meal.webp')) img.src = '/images/default-meal.webp';
  }
}
