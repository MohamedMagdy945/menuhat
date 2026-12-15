import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ToastService } from '../../../../../core/services/toast.service';
import { MenuProduct } from '../../models/menu-product.model';
import { ProductOfferTarget } from '../../models/product-offer-target.model';
import { MenuProductsService } from '../menu-products-page/menu-products.service';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * «خصم» dialog for one product: the size (or price) to discount, discount % + start / end time.
 * A size → PUT /MenuProductsOffers/UpdateMenuProductPriceOffer/{restaurantSerial} (productId +
 * productPriceId); a product without sizes → POST /MenuProductsOffers/AddMenuProductOffer/{restaurantSerial}.
 */
@Component({
  selector: 'app-product-offer-modal',
  imports: [DecimalPipe],
  templateUrl: './product-offer-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductOfferModalComponent {
  private readonly _products = inject(MenuProductsService);
  private readonly _toast = inject(ToastService);

  /** The product to discount; null = closed. */
  readonly product = input<MenuProduct | null>(null);
  readonly closed = output<void>();

  readonly discount = signal<number | null>(null);
  /** `datetime-local` values (local time, `YYYY-MM-DDTHH:mm`). */
  readonly fromTime = signal('');
  readonly toTime = signal('');
  readonly isSaving = this._products.isSavingOffer;

  /** Sizes of the product (each with its own id and price), else the product itself. */
  readonly targets = computed<ProductOfferTarget[]>(() => {
    const p = this.product();
    if (!p) return [];
    const sizes = (p.details ?? []).filter((d) => d.id > 0);
    if (sizes.length) {
      return sizes.map((d) => ({
        id: d.id,
        label: d.title || 'حجم',
        price: d.price,
        isSize: true,
      }));
    }
    return [{ id: p.id, label: p.productName || 'السعر', price: p.price, isSize: false }];
  });
  /** Chosen size (or the product itself when it has no sizes). */
  readonly targetId = signal(0);
  readonly target = computed(() => this.targets().find((t) => t.id === this.targetId()) ?? null);
  readonly basePrice = computed(() => this.target()?.price ?? 0);
  readonly newPrice = computed(() => {
    const d = this.discount() ?? 0;
    return Math.max(0, this.basePrice() * (1 - d / 100));
  });

  readonly error = computed(() => {
    if (!this.target()) return 'اختر الحجم أو السعر';
    const d = this.discount();
    if (d === null || !Number.isFinite(d) || d <= 0 || d >= 100) return 'أدخل نسبة خصم من 1 إلى 99';
    const from = new Date(this.fromTime()).getTime();
    const to = new Date(this.toTime()).getTime();
    if (Number.isNaN(from) || Number.isNaN(to)) return 'حدد بداية ونهاية الخصم';
    if (to <= from) return 'نهاية الخصم يجب أن تكون بعد بدايته';
    return '';
  });

  constructor() {
    // Fresh defaults each time a product is opened: now → 7 days later.
    effect(() => {
      if (!this.product()) return;
      const now = new Date();
      this.targetId.set(untracked(this.targets)[0]?.id ?? 0);
      this.discount.set(null);
      this.fromTime.set(toLocalInput(now));
      this.toTime.set(toLocalInput(new Date(now.getTime() + 7 * DAY_MS)));
    });
  }

  onTarget(value: string): void {
    this.targetId.set(Number(value) || 0);
  }

  onDiscount(value: string): void {
    this.discount.set(value === '' ? null : Number(value));
  }

  close(): void {
    if (!this.isSaving()) this.closed.emit();
  }

  save(): void {
    const target = this.target();
    const product = this.product();
    if (!target || !product || this.error() || this.isSaving()) return;
    const offer = {
      discount: Number(this.discount()),
      fromTime: new Date(this.fromTime()).toISOString(),
      toTime: new Date(this.toTime()).toISOString(),
    };
    // A size → UpdateMenuProductPriceOffer (product + size id); no sizes → AddMenuProductOffer.
    const request$ = target.isSize
      ? this._products.addProductPriceOffer({
          ...offer,
          productId: product.id,
          productPriceId: target.id,
        })
      : this._products.addProductOffer({ ...offer, productId: product.id });
    request$.subscribe({
      next: (res) => {
        const message = typeof res?.message === 'string' ? res.message : '';
        this._toast.success(message || 'تم إضافة الخصم بنجاح');
        this.closed.emit();
      },
      error: (err) => this._toast.error(errorText(err, 'تعذر إضافة الخصم، حاول مرة أخرى')),
    });
  }
}

function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Backend errors come as `{ message: string }`, `{ message: { value } }` or a plain string. */
function errorText(err: unknown, fallback: string): string {
  const body = (err as { error?: unknown })?.error;
  if (typeof body === 'string' && body.trim()) return body;
  const message = (body as { message?: unknown } | null)?.message;
  if (typeof message === 'string' && message) return message;
  const value = (message as { value?: unknown } | undefined)?.value;
  return typeof value === 'string' && value ? value : fallback;
}
