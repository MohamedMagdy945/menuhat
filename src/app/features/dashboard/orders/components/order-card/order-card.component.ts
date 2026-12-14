import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { OrderCardData } from '../../models/order-card-data.model';

/** Card's start-border color per status id — same hues as the status pills (OrdersService). */
const STATUS_ACCENTS: Record<number, string> = {
  1: 'border-s-amber-400',
  2: 'border-s-sky-400',
  3: 'border-s-cyan-400',
  4: 'border-s-emerald-400',
  5: 'border-s-rose-400',
  6: 'border-s-slate-300',
};

/**
 * One order in the owner's order list.
 * One grid, each piece rendered once: a stacked 2-column card below lg,
 * one row of fixed columns on lg+ (so all cards line up like a table).
 * Clicking the card opens the order; قبول / رفض (pending orders), تم الشحن
 * (accepted, status 2) and مكتمل (accepted takeaway / dine-in) don't.
 */
@Component({
  selector: 'app-order-card',
  standalone: true,
  imports: [RouterLink, DecimalPipe],
  templateUrl: './order-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderCardComponent {
  readonly order = input.required<OrderCardData>();

  readonly onAccept = output<string | number>();
  readonly onReject = output<string | number>();
  /** "تم الشحن" — POST /MenusOrders/Deliver/{id}. */
  readonly onShip = output<string | number>();
  /** "مكتمل" (takeaway / dine-in) — POST /MenusOrders/Complete/{id}. */
  readonly onComplete = output<string | number>();

  /** Accepted and being prepared (status 2): can be marked as shipped. */
  private readonly isPreparing = computed(
    () => !this.order().isPending && this.order().statusId === 2,
  );
  /** Takeaway (3) and dine-in (4) have nothing to ship: at status 2 they are completed instead. */
  private readonly isCompletedInPlace = computed(() =>
    [3, 4].includes(this.order().orderTypeId ?? 0),
  );
  readonly canShip = computed(() => this.isPreparing() && !this.isCompletedInPlace());
  readonly canComplete = computed(() => this.isPreparing() && this.isCompletedInPlace());

  readonly accentClass = computed(() => {
    const o = this.order();
    return o.isPending
      ? STATUS_ACCENTS[1]
      : (STATUS_ACCENTS[o.statusId ?? 0] ?? 'border-s-slate-200');
  });

  handleAccept(event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    this.onAccept.emit(this.order().id);
  }

  handleReject(event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    this.onReject.emit(this.order().id);
  }

  handleComplete(event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    this.onComplete.emit(this.order().id);
  }

  handleShip(event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    this.onShip.emit(this.order().id);
  }
}
