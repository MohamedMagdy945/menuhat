import { Component, input, ChangeDetectionStrategy, computed } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ProductStatItem } from '../../models/product-stat-item.model';

@Component({
  selector: 'app-most-ordered-card',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './most-ordered-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MostOrderedCardComponent {
  readonly product = input.required<ProductStatItem>();

  /** Ranks 1–3 get the solid orange badge. */
  readonly isTopThree = computed(() => {
    const rank = Number(this.product().rowNo);
    return rank >= 1 && rank <= 3;
  });
}
