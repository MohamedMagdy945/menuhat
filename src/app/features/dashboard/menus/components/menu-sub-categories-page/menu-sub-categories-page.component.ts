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
import { FormInputComponent } from '../../../../../shared/components/form-input/form-input.component';
import { LoadingButtonComponent } from '../../../../../shared/components/loading-button/loading-button.component';
import { AddMenuSubCategoryComponent } from '../add-menu-sub-category/add-menu-sub-category.component';

@Component({
  selector: 'app-menu-sub-categories-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FormInputComponent,
    LoadingButtonComponent,
    AddMenuSubCategoryComponent,
  ],
  templateUrl: './menu-sub-categories-page.component.html',
  styleUrl: './menu-sub-categories-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuSubCategoriesPageComponent implements OnInit {
  protected readonly subCategoriesService = inject(MenuSubCategoriesService);
  protected readonly menusService = inject(MenusService);
  protected readonly dashboardService = inject(DashboardService);
  private readonly router = inject(Router);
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
  readonly showEditModal = signal<boolean>(false);
  readonly showDeleteModal = signal<boolean>(false);

  // Active item & form fields
  readonly selectedSubCategory = signal<MenuSubCategory | null>(null);
  readonly formName = signal<string>('');
  readonly formNameEn = signal<string>('');
  readonly formMenuCategoryId = signal<number>(0);
  readonly formDescription = signal<string>('');
  readonly formPhotoBase64 = signal<string | null>(null);
  readonly formPhotoPreview = signal<string | null>(null);

  readonly restaurantName = computed<string>(() => {
    const data = this.dashboardService.dashboardData();
    return data?.restaurant?.name || 'كومبو سفن فودز';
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
    if (!this.dashboardService.dashboardData()) {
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
      queryParams: {
        menuCategoryId: catId,
        menuSubCategoryId: sub.id,
        subCategoryName: sub.menuSubCategoryName || sub.name,
        categoryName: sub.menuCategoryName || sub.mainCategoryName,
      },
    });
  }

  resolveImageUrl(url: string | null | undefined): string {
    return this.subCategoriesService.resolveImageUrl(url);
  }

  goBack(): void {
    this.router.navigate(['/dashboard/menu/details']);
  }

  setCategoryFilter(catId: number): void {
    if (catId === this.activeCategoryFilter()) return;
    this.loadSubCategories(catId);
  }

  // =========================================================================
  // Image Selection (Base64)
  // =========================================================================
  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        this.formPhotoPreview.set(result);
        // Extract raw base64 string
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        this.formPhotoBase64.set(base64);
      };
      reader.readAsDataURL(file);
    }
  }

  removeImage(): void {
    this.formPhotoPreview.set(null);
    this.formPhotoBase64.set(null);
  }

  // =========================================================================
  // Add Modal Actions
  // =========================================================================
  toggleAddForm(): void {
    this.isAddOpen.update((open) => !open);
  }

  // =========================================================================
  // Edit Modal Actions
  // =========================================================================
  openEditModal(sub: MenuSubCategory): void {
    this.selectedSubCategory.set(sub);
    this.formName.set(sub.menuSubCategoryName || sub.name || '');
    this.formNameEn.set(sub.menuSubCategoryName_En || sub.name_En || '');
    this.formMenuCategoryId.set(
      sub.menuCategoryId || sub.menuMainCategoryId || this.activeCategoryFilter() || 0,
    );
    this.formDescription.set(sub.description || '');
    this.formPhotoBase64.set(null);
    this.formPhotoPreview.set(sub.photoURL ? this.resolveImageUrl(sub.photoURL) : null);
    this.showEditModal.set(true);
  }

  closeEditModal(): void {
    this.showEditModal.set(false);
    this.selectedSubCategory.set(null);
  }

  saveEditSubCategory(): void {
    const sub = this.selectedSubCategory();
    const name = this.formName().trim();
    const catId = this.formMenuCategoryId();
    if (!sub || !name || !catId) return;

    this.subCategoriesService
      .updateSubCategory(sub.id, {
        name,
        name_En: this.formNameEn().trim() || undefined,
        menuCategoryId: catId,
        description: this.formDescription().trim() || undefined,
        photoBase64: this.formPhotoBase64(),
      })
      .subscribe({
        next: () => {
          this.closeEditModal();
        },
      });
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
      },
    });
  }
}
