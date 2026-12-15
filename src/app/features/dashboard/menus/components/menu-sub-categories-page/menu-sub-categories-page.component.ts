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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MenuSubCategoriesService } from './menu-sub-categories.service';
import { MenusService } from '../../menus.service';
import { DashboardService } from '../../../dashboard/dashboard.service';
import { MenuSubCategory } from '../../models/menu-sub-category.model';
import { MenuMainCategory } from '../../models/menu-main-category.model';
import { FormSelectComponent } from '../../../../../shared/components/form-select/form-select.component';
import { ToastService } from '../../../../../core/services/toast.service';
import { AddMenuSubCategoryComponent } from '../add-menu-sub-category/add-menu-sub-category.component';

@Component({
  selector: 'app-menu-sub-categories-page',
  standalone: true,
  imports: [CommonModule, FormsModule, FormSelectComponent, AddMenuSubCategoryComponent],
  templateUrl: './menu-sub-categories-page.component.html',
  styleUrl: './menu-sub-categories-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuSubCategoriesPageComponent implements OnInit {
  protected readonly subCategoriesService = inject(MenuSubCategoriesService);
  protected readonly menusService = inject(MenusService);
  protected readonly dashboardService = inject(DashboardService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  // Signals
  readonly subCategories = this.subCategoriesService.subCategories;
  readonly mainCategories = this.menusService.mainCategories;
  readonly isLoading = this.subCategoriesService.isLoading;
  readonly isSaving = this.subCategoriesService.isSaving;
  readonly errorMessage = this.subCategoriesService.errorMessage;

  /** Main category being shown (route id, else the first main category); also the add form default. */
  readonly activeCategoryFilter = this.subCategoriesService.selectedCategoryId;

  // Modals state
  /** Inline «إضافة قسم فرعي» form (replaces the filters and list while open). */
  readonly isAddOpen = signal<boolean>(false);
  /** Sub-category being edited in the same inline form (replaces the list while open). */
  readonly editingSub = signal<MenuSubCategory | null>(null);
  readonly showDeleteModal = signal<boolean>(false);

  // Active item & form fields
  readonly selectedSubCategory = signal<MenuSubCategory | null>(null);

  readonly restaurantName = computed<string>(() => {
    const data = this.dashboardService.dashboardData();
    return data?.restaurant?.name || '';
  });

  readonly filteredSubCategories = computed(() => {
    const filterId = this.activeCategoryFilter();
    const list = this.subCategories();
    if (!filterId) return list;
    return list.filter((item) => {
      const itemCatId = Number(item.menuCategoryId ?? item.menuMainCategoryId ?? 0);
      return !itemCatId || itemCatId === filterId;
    });
  });

  ngOnInit(): void {
    // Reload when the restaurant is missing (e.g. right after creating it).
    if (!this.dashboardService.dashboardData()?.restaurant?.id) {
      this.dashboardService.loadDashboard();
    }

    // Main category from /subcategories/:id (or ?menuCategoryId=); 0 = none given.
    const qParam =
      this.route.snapshot.queryParamMap.get('menuCategoryId') ||
      this.route.snapshot.queryParamMap.get('MenuCategoryId');
    const routeParam = this.route.snapshot.paramMap.get('id');
    const initialCatId = Number(qParam || routeParam) || 0;

    // Clears the previous visit's list, then loads the route's main category right away.
    this.loadSubCategories(initialCatId);

    // Main categories feed the filter chips and the add form; without a route id, show the first.
    this.menusService.getAllMainCategories().subscribe({
      next: (cats) => {
        if (!initialCatId && cats.length > 0) this.loadSubCategories(cats[0].id);
      },
    });
  }

  loadSubCategories(catId: number | null): void {
    this.subCategoriesService.getAllSubCategories(catId).subscribe();
  }

  openProducts(sub: MenuSubCategory): void {
    const catId = sub.menuCategoryId || sub.menuMainCategoryId || this.activeCategoryFilter();
    this.router.navigate(['/dashboard/menu/products'], {
      queryParams: { menuCategoryId: catId, menuSubCategoryId: sub.id },
    });
  }

  resolveImageUrl(url: string | null | undefined): string {
    return this.subCategoriesService.resolveImageUrl(url);
  }

  goBack(): void {
    this.router.navigate(['/dashboard/menu/details']);
  }

  setCategoryFilter(catId: number): void {
    if (!catId || catId === this.activeCategoryFilter()) return;
    this.loadSubCategories(catId);
  }

  // =========================================================================
  // Add Modal Actions
  // =========================================================================
  toggleAddForm(): void {
    this.isAddOpen.update((open) => !open);
  }

  // =========================================================================
  // Inline edit (same form as add)
  // =========================================================================
  openEdit(sub: MenuSubCategory): void {
    this.isAddOpen.set(false);
    this.editingSub.set(sub);
  }

  closeForm(): void {
    this.isAddOpen.set(false);
    this.editingSub.set(null);
  }

  // =========================================================================
  // Delete Modal Actions
  // =========================================================================
  askDeleteSubCategory(sub: MenuSubCategory): void {
    this.selectedSubCategory.set(sub);
    this.showDeleteModal.set(true);
  }

  deleteSubCategory(): void {
    const sub = this.selectedSubCategory();
    if (!sub) return;

    this.subCategoriesService.deleteSubCategory(sub.id).subscribe({
      next: () => {
        this.showDeleteModal.set(false);
        this.selectedSubCategory.set(null);
        this.toast.success('تم حذف القسم الفرعي');
      },
      error: (err) => this.toast.error(errorText(err, 'تعذر حذف القسم الفرعي، حاول مرة أخرى')),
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
