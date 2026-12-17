import { Component, ChangeDetectionStrategy, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MenuCardComponent } from './components/menu-card/menu-card.component';
import { MenuRestaurantCardData } from './models/menu-restaurant-card-data.model';
import { DashboardService } from '../dashboard/dashboard.service';
import { MenusService } from './menus.service';

@Component({
  selector: 'app-dashboard-menus',
  standalone: true,
  imports: [CommonModule, RouterLink, MenuCardComponent],
  templateUrl: './menus.component.html',
  styleUrl: './menus.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenusComponent implements OnInit {
  protected readonly dashboardService = inject(DashboardService);
  protected readonly menusService = inject(MenusService);
  private readonly router = inject(Router);

  readonly restaurant = computed<MenuRestaurantCardData>(() => {
    const data = this.dashboardService.dashboardData();
    const rest = data?.restaurant;
    return {
      id: rest?.id ?? 0,
      name: rest?.name || '',
      location: rest?.location || '',
      isOpen: this.dashboardService.isRestaurantOpen(),
      isVisible: rest?.isVisible !== false,
      coverUrl: rest?.coverUrl ? this.dashboardService.resolveImageUrl(rest.coverUrl) : '',
      profileUrl: rest?.profileUrl ? this.dashboardService.resolveImageUrl(rest.profileUrl) : '',
      pdfUrl: rest?.pdfUrl ? this.dashboardService.resolveImageUrl(rest.pdfUrl) : '',
      qrCodeUrl: rest?.qrCodeUrl ? this.dashboardService.resolveImageUrl(rest.qrCodeUrl) : '',
      visitsCount: rest?.visitsCount ?? 0,
      rating: Number(rest?.rating) || 0,
      reviewsCount: Number(rest?.reviewsCount) || 0,
    };
  });

  ngOnInit(): void {
    // Reload when the restaurant is missing (e.g. right after creating it).
    if (!this.dashboardService.dashboardData()?.restaurant?.id) {
      this.dashboardService.loadDashboard();
    }
    this.menusService.getAllMainCategories().subscribe();
  }

  openDetails(): void {
    this.router.navigate(['/dashboard/menu/details']);
  }
}
