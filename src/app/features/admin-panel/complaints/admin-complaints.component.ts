import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Subject, Subscription, debounceTime } from 'rxjs';
import { SearchInputComponent } from '../../../shared/components/search-input/search-input.component';
import { toAdminComplaintRow } from './admin-complaint.utils';
import { AdminComplaintsService } from './admin-complaints.service';
import { AdminComplaint } from './models/admin-complaint.model';
import { AdminComplaintRow } from './models/admin-complaint-row.model';
import { AdminComplaintStatus } from './models/admin-complaint-status.model';

const PAGE_SIZE = 15;

/**
 * Admin complaints — `/admin/complaints`.
 * GET /Admin/GetComplaintSupport (search, date range, paging). Table design follows the owner
 * dashboard complaints table (dashboard/support/support-tracking); a row / "عرض التفاصيل"
 * opens components/complaint-details (`/admin/complaints/:id`, the complaint passed in router state).
 */
@Component({
  selector: 'app-admin-complaints',
  imports: [SearchInputComponent, DatePipe, DecimalPipe],
  templateUrl: './admin-complaints.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminComplaintsComponent {
  private readonly _service = inject(AdminComplaintsService);
  private readonly _router = inject(Router);

  readonly complaints = signal<AdminComplaint[]>([]);
  readonly itemsCount = signal(0);
  readonly totalPages = signal(1);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);

  readonly page = signal(1);
  readonly search = signal('');
  readonly fromDate = signal('');
  readonly toDate = signal('');

  private readonly _statuses = signal<AdminComplaintStatus[]>([]);

  readonly hasFilters = computed(
    () => !!this.search().trim() || !!this.fromDate() || !!this.toDate(),
  );

  readonly rows = computed<AdminComplaintRow[]>(() => {
    const statuses = this._statuses();
    return this.complaints().map((c) => toAdminComplaintRow(c, statuses));
  });

  /** Page numbers to show; 0 marks a gap ("…"). */
  readonly pageItems = computed<number[]>(() => {
    const total = this.totalPages();
    const current = this.page();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const sorted = [...new Set([1, total, current, current - 1, current + 1])]
      .filter((p) => p >= 1 && p <= total)
      .sort((a, b) => a - b);
    const result: number[] = [];
    sorted.forEach((p, i) => {
      if (i > 0 && p - sorted[i - 1] > 1) result.push(0);
      result.push(p);
    });
    return result;
  });

  /** Footer text, e.g. "عرض 1 إلى 15 من أصل 42 شكوى". */
  readonly rangeLabel = computed(() => {
    const count = this.itemsCount();
    if (count === 0) return '';
    const from = (this.page() - 1) * PAGE_SIZE + 1;
    const to = Math.min(from + this.complaints().length - 1, count);
    return `عرض ${from} إلى ${to} من أصل ${count} شكوى`;
  });

  private readonly _searchChanges = new Subject<void>();
  private _request?: Subscription;

  constructor() {
    this._searchChanges
      .pipe(debounceTime(400), takeUntilDestroyed())
      .subscribe(() => this.goToPage(1));
    inject(DestroyRef).onDestroy(() => this._request?.unsubscribe());

    this._service.getStatuses().subscribe({
      next: (list) => this._statuses.set(list),
      error: (err) => console.error('Failed to load complaint statuses:', err),
    });
    this.load();
  }

  onSearch(value: string): void {
    this.search.set(value);
    this._searchChanges.next();
  }

  onDate(which: 'from' | 'to', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    (which === 'from' ? this.fromDate : this.toDate).set(value);
    this.goToPage(1);
  }

  clearFilters(): void {
    this.search.set('');
    this.fromDate.set('');
    this.toDate.set('');
    this.goToPage(1);
  }

  goToPage(page: number): void {
    this.page.set(Math.min(Math.max(page, 1), Math.max(this.totalPages(), 1)));
    this.load();
  }

  load(): void {
    this._request?.unsubscribe();
    this.isLoading.set(true);
    this.error.set(null);

    this._request = this._service
      .getComplaints({
        pageNumber: this.page(),
        pageSize: PAGE_SIZE,
        searchValue: this.search(),
        dateFrom: this.fromDate(),
        dateTo: this.toDate(),
      })
      .subscribe({
        next: (res) => {
          this.complaints.set(res.items);
          this.itemsCount.set(res.itemsCount);
          this.totalPages.set(Math.max(res.totalPages, 1));
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load complaints:', err);
          this.isLoading.set(false);
          this.error.set('تعذر تحميل الشكاوي');
        },
      });
  }

  /** Row click / "عرض التفاصيل" → complaint-details page (row data passed in the router state). */
  openDetails(row: AdminComplaintRow): void {
    this._router.navigate(['/admin/complaints', row.complaint.id], {
      state: { complaint: row.complaint },
    });
  }
}
