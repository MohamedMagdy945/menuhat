import { Component, ChangeDetectionStrategy, input, output, signal } from '@angular/core';
import { CategoryItem } from '../../models/category-item.model';
import { resolveImageUrl } from '../../../../shared/utils/resolve-image-url';

/** Category (or sub-category) chips with their photo (icon when there is none); "الكل" first. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-restaurant-categories',
  standalone: true,
  imports: [],
  templateUrl: './restaurant-categories.component.html',
  styleUrl: './restaurant-categories.component.css',
})
export class RestaurantCategoriesComponent {
  readonly categories = input.required<CategoryItem[]>();
  readonly selectedCategory = input.required<number | null>();
  readonly categorySelected = output<number | null>();
  /** Material Symbols icon shown when an item has no photo (main vs sub categories differ). */
  readonly fallbackIcon = input('restaurant_menu');

  /** Ids whose photo failed to load → shown with the icon instead. */
  private readonly brokenPhotos = signal<ReadonlySet<number>>(new Set());

  /** Resolved photo URL, or '' when the item has no photo or it failed to load. */
  photoUrl(category: CategoryItem): string {
    if (this.brokenPhotos().has(category.id)) return '';
    return resolveImageUrl(category.photoURL?.trim());
  }

  onPhotoError(categoryId: number): void {
    this.brokenPhotos.update((ids) => new Set(ids).add(categoryId));
  }

  onSelectCategory(categoryId: number | null): void {
    this.categorySelected.emit(categoryId);
  }
}
