import { Component, input, output, computed, ChangeDetectionStrategy } from '@angular/core';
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

  /** Main photo failed: try the cover once, then the local banner (never loops). */
  onPhotoError(event: Event): void {
    const img = event.target as HTMLImageElement;
    const fallback = '/images/banner-3.webp';
    const cover = this.restaurant().coverUrl;
    if (img.dataset['fallback'] === 'cover' || !cover) {
      if (!img.src.endsWith(fallback)) img.src = fallback;
      return;
    }
    img.dataset['fallback'] = 'cover';
    img.src = cover;
  }
}
