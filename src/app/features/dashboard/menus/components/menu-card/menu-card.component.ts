import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MenuRestaurantCardData } from '../../models/menu-restaurant-card-data.model';

@Component({
  selector: 'app-menu-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './menu-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuCardComponent {
  readonly restaurant = input.required<MenuRestaurantCardData>();
  readonly onViewDetails = output<void>();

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
