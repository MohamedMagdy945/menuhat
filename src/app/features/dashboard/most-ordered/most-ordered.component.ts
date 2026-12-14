import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  inject,
  OnInit,
  signal,
  computed,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MostOrderedService } from './most-ordered.service';
import { ProductStatItem } from './models/product-stat-item.model';
import { MostOrderedPeriodFilter } from './models/most-ordered-period-filter.model';
import { DateFilterType } from '../../../shared/models/date-filter-type.model';
import { MostOrderedCardComponent } from './components/most-ordered-card/most-ordered-card.component';

@Component({
  selector: 'app-most-ordered',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe, MostOrderedCardComponent],
  templateUrl: './most-ordered.component.html',
  styleUrl: './most-ordered.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MostOrderedComponent implements OnInit {
  protected readonly mostOrderedService = inject(MostOrderedService);
  /** The request in flight — cancelled when the filter changes, so an old answer never wins. */
  private _request?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this._request?.unsubscribe());
  }

  readonly filterPeriod = signal<MostOrderedPeriodFilter>('all');
  /** yyyy-MM-dd of the date picker (local day, used when the period is `custom`). */
  readonly selectedDate = signal<string>(localIsoDate(new Date()));
  readonly errorMessage = this.mostOrderedService.errorMessage;
  /** Latest day the picker allows (no orders exist in the future). */
  readonly today = localIsoDate(new Date());
  readonly isLoading = this.mostOrderedService.isLoading;
  readonly searchQuery = signal<string>('');
  readonly selectedCategory = signal<string>('all');
  readonly showAll = signal<boolean>(true);

  // Formatted Date Label (e.g., "24 أكتوبر 2023")
  readonly formattedSelectedDate = computed(() => {
    if (this.filterPeriod() !== 'custom') return 'اختر تاريخ';
    try {
      const [y, m, day] = this.selectedDate().split('-').map(Number);
      const d = new Date(y, (m || 1) - 1, day || 1);
      if (isNaN(d.getTime())) return 'جميع التواريخ';
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(d);
    } catch {
      return this.selectedDate();
    }
  });

  /** Items of the selected period, exactly as the server returned them. */
  readonly items = computed<ProductStatItem[]>(() => this.mostOrderedService.productStats());

  // Summary Metrics
  readonly totalProductsCount = computed(() => this.items().length);

  readonly totalOrdersSum = computed(() =>
    this.items().reduce((sum, item) => sum + (item.productCount || 0), 0),
  );

  readonly topProduct = computed(() => this.items()[0] || null);

  readonly topCategory = computed(() => {
    const counts: Record<string, number> = {};
    for (const it of this.items()) {
      if (it.menuSubCategoryName) {
        counts[it.menuSubCategoryName] =
          (counts[it.menuSubCategoryName] || 0) + (it.productCount || 1);
      }
    }
    let bestCat = '—';
    let max = 0;
    for (const [cat, sum] of Object.entries(counts)) {
      if (sum > max) {
        max = sum;
        bestCat = cat;
      }
    }
    return bestCat;
  });

  readonly categories = computed(() => {
    const set = new Set<string>();
    this.items().forEach((item) => {
      if (item.menuSubCategoryName) set.add(item.menuSubCategoryName.trim());
    });
    return ['all', ...Array.from(set)];
  });

  readonly filteredItems = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const cat = this.selectedCategory();

    const result = this.items().filter((it) => {
      const matchCat =
        cat === 'all' || (it.menuSubCategoryName && it.menuSubCategoryName.trim() === cat);
      const matchSearch =
        !q ||
        it.name.toLowerCase().includes(q) ||
        (it.menuSubCategoryName && it.menuSubCategoryName.toLowerCase().includes(q)) ||
        (it.title && it.title.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });

    if (!this.showAll() && result.length > 6) {
      return result.slice(0, 6);
    }
    return result;
  });

  ngOnInit(): void {
    this.fetchData();
  }

  setPeriod(period: MostOrderedPeriodFilter): void {
    this.filterPeriod.set(period);
    this.fetchData();
  }

  /**
   * Opens the native calendar. A transparent date input only opens on its tiny calendar icon in
   * desktop browsers, so the button calls showPicker() (focus + click as a fallback).
   */
  openDatePicker(input: HTMLInputElement): void {
    try {
      if (typeof input.showPicker === 'function') {
        input.showPicker();
        return;
      }
    } catch {
      // showPicker throws outside a user gesture or in some embedded contexts; fall back below.
    }
    input.focus();
    input.click();
  }

  /** A day picked in the date picker replaces the period buttons (`custom`). */
  onDateChange(newDate: string): void {
    if (!newDate) return;
    this.selectedDate.set(newDate);
    this.filterPeriod.set('custom');
    this.fetchData();
  }

  fetchData(): void {
    const period = this.filterPeriod();
    // A sub-category picked for another period may not exist in the new results.
    this.selectedCategory.set('all');
    let dateFilter: DateFilterType = 'None';
    let startDate: string | undefined;
    let endDate: string | undefined;

    if (period === 'custom') {
      const day = this.selectedDate();
      startDate = `${day}T00:00:00`;
      endDate = `${day}T23:59:59`;
    } else {
      switch (period) {
        case 'today':
          dateFilter = 'CurrentDate';
          break;
        case 'yesterday':
          dateFilter = 'Yesterday';
          break;
        case 'week':
          dateFilter = 'LastSevenDays';
          break;
        case 'all':
        default:
          dateFilter = 'None';
          break;
      }
    }

    this._request?.unsubscribe();
    this._request = this.mostOrderedService
      .getProductStats({
        SortField: 'id',
        DateFilter: dateFilter,
        StartDate: startDate,
        EndDate: endDate,
      })
      .subscribe();
  }

  setCategory(cat: string): void {
    this.selectedCategory.set(cat);
  }

  toggleShowAll(): void {
    this.showAll.update((v) => !v);
  }
}

/** yyyy-MM-dd in the user's local time zone (toISOString would give the UTC day). */
function localIsoDate(d: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
