import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { DashboardService } from '../../../dashboard/dashboard.service';
import { MenusService } from '../../menus.service';
import { MenuMainCategory } from '../../models/menu-main-category.model';
import { ToastService } from '../../../../../core/services/toast.service';
import { AddMenuCategoryComponent } from '../add-menu-category/add-menu-category.component';

@Component({
  selector: 'app-menu-categories-page',
  standalone: true,
  imports: [CommonModule, FormsModule, AddMenuCategoryComponent],
  templateUrl: './menu-categories-page.component.html',
  styleUrl: './menu-categories-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuCategoriesPageComponent implements OnInit {
  protected readonly dashboardService = inject(DashboardService);
  protected readonly menusService = inject(MenusService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  // Categories signals from service
  readonly mainCategories = this.menusService.mainCategories;
  readonly isLoading = this.menusService.isLoading;
  readonly isSaving = this.menusService.isSaving;

  // Modals state
  /** Inline «إضافة قسم رئيسي» form above the list. */
  readonly isAddOpen = signal<boolean>(false);
  /** Category being edited in the same inline form (replaces the list while open). */
  readonly editingCategory = signal<MenuMainCategory | null>(null);
  readonly showDeleteModal = signal<boolean>(false);

  // Active item & form fields
  readonly selectedCategory = signal<MenuMainCategory | null>(null);

  readonly restaurantName = computed<string>(() => {
    const data = this.dashboardService.dashboardData();
    return data?.restaurant?.name || '';
  });

  ngOnInit(): void {
    // Reload when the restaurant is missing (e.g. right after creating it).
    if (!this.dashboardService.dashboardData()?.restaurant?.id) {
      this.dashboardService.loadDashboard();
    }
    this.menusService.getAllMainCategories().subscribe();
  }

  resolveImageUrl(url: string | null | undefined): string {
    return this.menusService.resolveImageUrl(url);
  }

  goBack(): void {
    this.router.navigate(['/dashboard/menu/details']);
  }

  /** Card click → that category's sub-categories (/dashboard/menu/subcategories/:id). */
  openSubCategories(cat: MenuMainCategory): void {
    this.router.navigate(['/dashboard/menu/subcategories', cat.id]);
  }

  toggleAddForm(): void {
    this.isAddOpen.update((open) => !open);
  }

  openEdit(cat: MenuMainCategory): void {
    this.isAddOpen.set(false);
    this.editingCategory.set(cat);
  }

  closeForm(): void {
    this.isAddOpen.set(false);
    this.editingCategory.set(null);
  }

  askDeleteCategory(cat: MenuMainCategory): void {
    this.selectedCategory.set(cat);
    this.showDeleteModal.set(true);
  }

  deleteCategory(): void {
    const cat = this.selectedCategory();
    if (!cat) return;

    this.menusService.deleteMainCategory(cat.id).subscribe({
      next: () => {
        this.showDeleteModal.set(false);
        this.selectedCategory.set(null);
        this.toast.success('تم حذف القسم الرئيسي');
      },
      error: (err) => this.toast.error(errorText(err, 'تعذر حذف القسم، حاول مرة أخرى')),
    });
  }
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
