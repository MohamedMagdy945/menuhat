import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { OwnerReportsService } from './owner-reports.service';
import { DailyMenuOrderItem } from './models/daily-menu-order-item.model';
import { DailyMenuOrdersQuery } from './models/daily-menu-orders-query.model';
import { ReportPeriod } from './models/report-period.model';
import { DateFilterType } from '../../../shared/models/date-filter-type.model';
import { ReportItemCardComponent } from './components/report-item-card/report-item-card.component';

const PAGE_SIZE = 12;

const PERIOD_FILTERS: Record<ReportPeriod, DateFilterType> = {
  all: 'None',
  today: 'CurrentDate',
  yesterday: 'Yesterday',
  week: 'LastSevenDays',
};

@Component({
  selector: 'app-dashboard-reports',
  standalone: true,
  imports: [CommonModule, ReportItemCardComponent],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsComponent {
  protected readonly reportsService = inject(OwnerReportsService);

  readonly isLoading = this.reportsService.isLoading;
  readonly dailyMenuOrders = this.reportsService.dailyMenuOrders;

  readonly periods: { id: ReportPeriod; label: string }[] = [
    { id: 'all', label: 'الكل' },
    { id: 'today', label: 'اليوم' },
    { id: 'yesterday', label: 'أمس' },
    { id: 'week', label: 'آخر 7 أيام' },
  ];
  readonly period = signal<ReportPeriod>('all');
  readonly currentPage = signal(1);

  readonly dailyReportItems = computed<DailyMenuOrderItem[]>(
    () => this.dailyMenuOrders()?.items ?? [],
  );
  readonly totalPages = computed(() => Math.max(1, this.dailyMenuOrders()?.totalPages ?? 1));
  readonly totalCount = computed(() => this.dailyMenuOrders()?.itemsCount ?? 0);

  /** Up to 5 page numbers around the current page. */
  readonly pages = computed<number[]>(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const range: number[] = [];
    for (let i = Math.max(1, current - 2); i <= Math.min(total, current + 2); i++) range.push(i);
    return range;
  });

  private readonly query = computed<DailyMenuOrdersQuery>(() => ({
    dateFilter: PERIOD_FILTERS[this.period()],
    pageNumber: this.currentPage(),
    pageSize: PAGE_SIZE,
  }));

  constructor() {
    // Reload whenever the tab or page changes; switchMap drops stale responses.
    toObservable(this.query)
      .pipe(
        switchMap((query) => this.reportsService.getDailyMenuOrders(query)),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  setPeriod(period: ReportPeriod): void {
    if (period === this.period()) return;
    this.period.set(period);
    this.currentPage.set(1);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) return;
    this.currentPage.set(page);
  }
}
