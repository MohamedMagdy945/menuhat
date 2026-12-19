import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ToastService } from '../../../../../core/services/toast.service';
import { AdminCategoriesService } from '../../admin-categories.service';
import { AdminCategory } from '../../models/admin-category.model';
import { AdminCategoryTile } from '../../models/admin-category-tile.model';
import { resolveAdminFileUrl } from '../../../utils/admin-file-url';
import { ConfirmModalComponent } from '../../../../../shared/components/confirm-modal/confirm-modal.component';
import { RestaurantPageStore } from '../../restaurant-page.store';

/**
 * "الأقسام" tab of the restaurant page (`…/edit/categories`): the restaurant's main categories.
 * Design matches the owner dashboard's `MenuCategoriesPageComponent`.
 * GET /Admin/GetAllMainCategory?MenuId; delete → DELETE /Admin/DeleteMainCategory/{id}.
 */
@Component({
  selector: 'app-restaurant-category-section',
  imports: [RouterLink, ConfirmModalComponent],
  templateUrl: './restaurant-category-section.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class RestaurantCategorySectionComponent {
  private readonly _categoriesService = inject(AdminCategoriesService);
  private readonly _toast = inject(ToastService);
  private readonly _router = inject(Router);
  readonly store = inject(RestaurantPageStore);

  readonly categories = signal<AdminCategory[]>([]);
  readonly isLoading = signal(true);
  readonly error = signal(false);
  readonly brokenPhotos = signal<ReadonlySet<number>>(new Set());

  readonly deletingId = signal<number | null>(null);
  readonly pendingDelete = signal<AdminCategory | null>(null);
  readonly deleteMessage = computed(
    () =>
      `هل أنت متأكد من حذف قسم "${this.pendingDelete()?.menuMainCategoryName ?? ''}"؟ لا يمكن التراجع عن هذا الإجراء.`,
  );

  readonly tiles = computed<AdminCategoryTile[]>(() =>
    this.categories().map((c) => ({
      id: c.id,
      name: c.menuMainCategoryName,
      nameEn: c.menuMainCategoryName_En,
      photoUrl: this.brokenPhotos().has(c.id) ? '' : resolveAdminFileUrl(c.photoURL),
      order: c.catOrder ?? c.no,
      subtitle: c.description?.trim() || null,
      subtitleIcon: 'notes',
      editLink: this.store.link('categories', c.id, 'edit'),
      openLink: this.store.link('categories', c.id, 'subcategories'),
    })),
  );

  constructor() {
    // The restaurant may still be loading when the tab URL is opened directly.
    effect(() => {
      if (this.store.ready()) untracked(() => this.load());
    });
  }

  load(): void {
    this.isLoading.set(true);
    this.error.set(false);
    this._categoriesService
      .getCategories({ pageNumber: 1, pageSize: 100, menuId: this.store.menuId() })
      .subscribe({
        next: (res) => {
          this.brokenPhotos.set(new Set());
          this.categories.set(
            [...res.items].sort((a, b) => (a.catOrder ?? a.no ?? 0) - (b.catOrder ?? b.no ?? 0)),
          );
          this.store.categoriesCount.set(res.itemsCount || res.items.length);
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load restaurant categories:', err);
          this.isLoading.set(false);
          this.error.set(true);
        },
      });
  }

  openSubCategories(row: AdminCategoryTile): void {
    this._router.navigate(row.openLink);
  }

  askDelete(id: number): void {
    if (this.deletingId() !== null) return;
    this.pendingDelete.set(this.categories().find((c) => c.id === id) ?? null);
  }

  confirmDelete(): void {
    const category = this.pendingDelete();
    if (!category || this.deletingId() !== null) return;

    this.deletingId.set(category.id);
    this._categoriesService.deleteCategory(category.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.pendingDelete.set(null);
        this.categories.update((list) => list.filter((c) => c.id !== category.id));
        this.store.categoriesCount.update((n) => Math.max(n - 1, 0));
        this._toast.success('تم حذف القسم');
      },
      error: (err) => {
        console.error('Failed to delete category:', err);
        this.deletingId.set(null);
        this.pendingDelete.set(null);
        this._toast.error(err?.error?.message?.value || err?.error?.message || 'تعذر حذف القسم');
      },
    });
  }

  onPhotoError(id: number): void {
    this.brokenPhotos.update((set) => {
      const next = new Set(set);
      next.add(id);
      return next;
    });
  }
}
