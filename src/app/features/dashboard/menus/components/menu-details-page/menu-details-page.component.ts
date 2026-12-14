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
import { MenuSubCategory } from '../../models/menu-sub-category.model';
import { MenuRestaurantCardData } from '../../models/menu-restaurant-card-data.model';
import { MenuViewSubSection } from '../../models/menu-view-sub-section.model';
import { ToastService } from '../../../../../core/services/toast.service';

@Component({
  selector: 'app-menu-details-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './menu-details-page.component.html',
  styleUrl: './menu-details-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuDetailsPageComponent implements OnInit {
  protected readonly dashboardService = inject(DashboardService);
  private readonly _toast = inject(ToastService);
  protected readonly menusService = inject(MenusService);
  private readonly router = inject(Router);

  readonly subSection = signal<MenuViewSubSection>('none');

  // Toggle switches — state lives in DashboardService (filled by GET /Dashboard).
  readonly isMenuClosed = computed(() => !this.dashboardService.isRestaurantOpen());
  readonly isMenuHidden = computed(() => !this.dashboardService.isMenuVisible());
  readonly isUpdatingOpenStatus = this.dashboardService.isUpdatingOpenStatus;
  readonly isUpdatingVisibility = this.dashboardService.isUpdatingVisibility;

  // Modals state
  readonly showQrModal = signal<boolean>(false);
  readonly showDeletePdfModal = signal<boolean>(false);
  readonly showAddCategoryModal = signal<boolean>(false);
  readonly showAddSubCategoryModal = signal<boolean>(false);

  // Form inputs
  readonly newCategoryName = signal<string>('');
  readonly newSubCategoryName = signal<string>('');
  readonly selectedMainCatId = signal<number>(1);

  // Categories signals
  readonly mainCategories = this.menusService.mainCategories;
  readonly subCategories = this.menusService.subCategories;
  readonly isLoadingCategories = this.menusService.isLoading;

  readonly restaurant = computed<MenuRestaurantCardData>(() => {
    const data = this.dashboardService.dashboardData();
    const rest = data?.restaurant;
    return {
      id: rest?.id ?? 0,
      name: rest?.name || 'كومبو سفن فودز',
      location: rest?.location || 'السادس من أكتوبر، القاهرة',
      isOpen: !this.isMenuClosed(),
      isVisible: !this.isMenuHidden(),
      coverUrl: rest?.coverUrl
        ? this.dashboardService.resolveImageUrl(rest.coverUrl)
        : 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&auto=format&fit=crop&q=80',
      profileUrl: rest?.profileUrl ? this.dashboardService.resolveImageUrl(rest.profileUrl) : '',
      pdfUrl: rest?.pdfUrl ? this.dashboardService.resolveImageUrl(rest.pdfUrl) : '',
      qrCodeUrl: rest?.qrCodeUrl ? this.dashboardService.resolveImageUrl(rest.qrCodeUrl) : '',
      visitsCount: rest?.visitsCount || 6714,
      rating: Number(rest?.rating) || 0,
      reviewsCount: Number(rest?.reviewsCount) || 0,
    };
  });

  ngOnInit(): void {
    if (!this.dashboardService.dashboardData()) {
      this.dashboardService.loadDashboard();
    }
    this.menusService.getAllMainCategories().subscribe();
    this.menusService.getAllSubCategories().subscribe();
  }

  goBack(): void {
    if (this.subSection() !== 'none') {
      this.subSection.set('none');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    this.router.navigate(['/dashboard/menu']);
  }

  openCategories(): void {
    this.router.navigate(['/dashboard/menu/categories']);
  }

  openSubCategories(): void {
    this.router.navigate(['/dashboard/menu/subcategories']);
  }

  toggleCloseMenu(): void {
    this.dashboardService.toggleRestaurantStatus();
  }

  toggleHideMenu(): void {
    this.dashboardService.toggleMenuVisibility();
  }

  /** The restaurant's public page `/restaurants/{serial}` in a new tab (serial from ClientsMenus). */
  openElectronicMenu(): void {
    // Open the tab now (inside the click) so the browser does not block it, then point it at the page.
    const tab = window.open('', '_blank');
    this.menusService.resolveRestaurantSerial().subscribe((serial) => {
      if (!serial) {
        tab?.close();
        this._toast.error('تعذر فتح صفحة المطعم، حاول مرة أخرى');
        return;
      }
      const url = this.router.serializeUrl(this.router.createUrlTree(['/restaurants', serial]));
      if (tab) tab.location.href = url;
      else this.router.navigateByUrl(url);
    });
  }

  openPaperMenu(): void {
    const pdf = this.restaurant().pdfUrl;
    if (pdf) {
      window.open(pdf, '_blank');
    } else {
      this._toast.info('لم يتم رفع منيو ورقي (PDF) لهذا المطعم بعد.');
    }
  }

  openQrModal(): void {
    this.showQrModal.set(true);
  }

  closeQrModal(): void {
    this.showQrModal.set(false);
  }

  /** Opens the restaurant edit page (GET / PUT /ClientsMenus/{id}). */
  openEditInfo(): void {
    this.router.navigate(['/dashboard/menu/edit']);
  }

  openDeletePdfModal(): void {
    this.showDeletePdfModal.set(true);
  }

  confirmDeletePdf(): void {
    const data = this.dashboardService.dashboardData();
    if (data?.restaurant) {
      data.restaurant.pdfUrl = '';
      this.dashboardService.dashboardData.set({ ...data });
    }
    this.showDeletePdfModal.set(false);
  }

  createCategory(): void {
    const name = this.newCategoryName().trim();
    if (!name) return;
    this.menusService.createMainCategory({ name }).subscribe({
      next: () => {
        this.newCategoryName.set('');
        this.showAddCategoryModal.set(false);
      },
    });
  }

  deleteCategory(cat: MenuMainCategory): void {
    if (!confirm(`هل أنت متأكد من حذف قسم "${cat.menuMainCategoryName || cat.name}"؟`)) return;
    this.menusService.deleteMainCategory(cat.id).subscribe();
  }

  createSubCategory(): void {
    const name = this.newSubCategoryName().trim();
    const catId = this.selectedMainCatId();
    if (!name || !catId) return;
    this.menusService.createSubCategory({ name, menuMainCategoryId: catId }).subscribe({
      next: () => {
        this.newSubCategoryName.set('');
        this.showAddSubCategoryModal.set(false);
      },
    });
  }

  deleteSubCategory(sub: MenuSubCategory): void {
    if (!confirm(`هل أنت متأكد من حذف القسم الفرعي "${sub.name}"؟`)) return;
    this.menusService.deleteSubCategory(sub.id).subscribe();
  }
}
