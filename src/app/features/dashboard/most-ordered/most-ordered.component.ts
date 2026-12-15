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
  readonly errorMessage = this.mostOrderedService.errorMessage;
  readonly isLoading = this.mostOrderedService.isLoading;
  readonly searchQuery = signal<string>('');
  readonly selectedCategory = signal<string>('all');
  readonly showAll = signal<boolean>(true);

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

  fetchData(): void {
    const period = this.filterPeriod();
    // A sub-category picked for another period may not exist in the new results.
    this.selectedCategory.set('all');
    const dateFilter: DateFilterType =
      period === 'today'
        ? 'CurrentDate'
        : period === 'yesterday'
          ? 'Yesterday'
          : period === 'week'
            ? 'LastSevenDays'
            : 'None';

    this._request?.unsubscribe();
    this._request = this.mostOrderedService
      .getProductStats({
        SortField: 'id',
        DateFilter: dateFilter,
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
