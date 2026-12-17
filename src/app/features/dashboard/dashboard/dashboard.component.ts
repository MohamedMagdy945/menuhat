import {
  Component,
  inject,
  ChangeDetectionStrategy,
  OnInit,
  computed,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { DashboardOrderSectionComponent } from './components/dashboard-order-section/dashboard-order-section.component';
import { CountUpComponent } from '../../../shared/components/count-up/count-up.component';
import { DashboardService } from './dashboard.service';
import { environment } from '../../../core/environments/environment';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, DashboardOrderSectionComponent, CountUpComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
  protected readonly dashboardService = inject(DashboardService);

  readonly isRestaurantOpen = this.dashboardService.isRestaurantOpen;
  readonly isLoading = this.dashboardService.isLoadingDashboard;
  readonly dashboardData = this.dashboardService.dashboardData;

  ngOnInit(): void {
    this.dashboardService.loadDashboard();
  }

  resolveImageUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const path = url.startsWith('/') ? url : `/${url}`;
    return `${environment.filesUrl}${path}`;
  }

  /** The cover image failed to load → show the orange banner as when there is no cover. */
  readonly coverFailed = signal(false);

  readonly restaurant = computed(() => {
    const data = this.dashboardData();
    if (data?.restaurant) {
      return {
        id: data.restaurant.id,
        name: data.restaurant.name || 'مطعم جديد',
        branch: data.restaurant.location || '',
        rating: data.restaurant.rating || 0,
        reviewsCount: `+${data.restaurant.reviewsCount || 0} تقييم`,
        isOpen: this.isRestaurantOpen(),
        coverUrl: this.resolveImageUrl(data.restaurant.coverUrl),
        profileUrl: this.resolveImageUrl(data.restaurant.profileUrl),
        visitsCount: data.restaurant.visitsCount || 0,
        backgroundColor:
          (data.restaurant as any)?.backgroundColor || (data.restaurant as any)?.bgColor || null,
      };
    }
    return {
      id: 0,
      name: 'جاري التحميل...',
      branch: '',
      rating: 0,
      reviewsCount: '0 تقييم',
      isOpen: true,
      coverUrl: '',
      profileUrl: '',
      visitsCount: 0,
      backgroundColor: null,
    };
  });

  readonly statistics = computed(() => this.dashboardData()?.statistics);

  readonly orders = this.dashboardService.orders;

  toggleStatus(): void {
    this.dashboardService.toggleRestaurantStatus();
  }
}

export { DashboardComponent as DashboardHomeComponent };
