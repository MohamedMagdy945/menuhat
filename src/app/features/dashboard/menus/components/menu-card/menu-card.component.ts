import { Component, input, output, computed, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MenuRestaurantCardData } from '../../models/menu-restaurant-card-data.model';
import { CountUpComponent } from '../../../../../shared/components/count-up/count-up.component';

@Component({
  selector: 'app-menu-card',
  standalone: true,
  imports: [CommonModule, CountUpComponent],
  templateUrl: './menu-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuCardComponent {
  readonly restaurant = input.required<MenuRestaurantCardData>();
  readonly onViewDetails = output<void>();

  /** One decimal (4.428571 → 4.4) so the count-up ends on the same value as before. */
  readonly rating = computed(() => Math.round((this.restaurant().rating || 0) * 10) / 10);

  /** The profile photo failed to load → show the default restaurant image. */
  readonly photoFailed = signal(false);
}
