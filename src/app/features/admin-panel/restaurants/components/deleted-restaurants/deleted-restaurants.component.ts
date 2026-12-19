import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subject, Subscription, debounceTime } from 'rxjs';
import { CommonDateService } from '../../../../../core/common-data/common-date';
import { DropdownItem } from '../../../../../core/models/dropdown-item.model';
import { ToastService } from '../../../../../core/services/toast.service';
import { ConfirmModalComponent } from '../../../../../shared/components/confirm-modal/confirm-modal.component';
import { CountUpComponent } from '../../../../../shared/components/count-up/count-up.component';
import { FormSelectOption } from '../../../../../shared/models/form-select-option.model';
import { AdminRestaurantFiltersComponent } from '../restaurant-filters/restaurant-filters.component';
import { resolveAdminFileUrl } from '../../../utils/admin-file-url';
import { formatWorkingHours } from '../../../utils/admin-time';
import { AdminRestaurantsService } from '../../admin-restaurants.service';
import { AdminDeletedMenu } from '../../models/admin-deleted-menu.model';
import { AdminDeletedRestaurantRow } from '../../models/admin-deleted-restaurant-row.model';

const PAGE_SIZE = 20;

const COMPACT_NUMBER = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

/**
 * Deleted restaurants page — `/admin/restaurants/deleted`.
 * Lists soft-deleted restaurants (`GET /Admin/GetDeletedMenus`) and restores them (`PUT /Admin/RestoreMenu/{id}`).
 */
@Component({
  selector: 'app-admin-deleted-restaurants',
  imports: [RouterLink, AdminRestaurantFiltersComponent, ConfirmModalComponent, CountUpComponent],
  templateUrl: './deleted-restaurants.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDeletedRestaurantsComponent implements OnInit {
  private readonly _restaurantsService = inject(AdminRestaurantsService);
  private readonly _commonData = inject(CommonDateService);
  private readonly _toast = inject(ToastService);

  // Data
  readonly menus = signal<AdminDeletedMenu[]>([]);
  readonly totalCount = signal(0);
  readonly totalPages = signal(1);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);

  // Filters
  readonly page = signal(1);
  readonly search = signal('');
  readonly governmentId = signal<number | null>(null);
  readonly cityId = signal<number | null>(null);
  readonly governments = signal<DropdownItem[]>([]);
  readonly cities = signal<DropdownItem[]>([]);

  // Restore
  readonly restoringId = signal<number | null>(null);
  readonly pendingRestore = signal<AdminDeletedMenu | null>(null);
  readonly restoreMessage = 'هل أنت متأكد من استعادة هذا المطعم وإعادته إلى القائمة النشطة؟';

  readonly governmentOptions = computed<FormSelectOption[]>(() => [
    { value: 0, label: 'كل المحافظات' },
    ...this.governments().map((g) => ({ value: g.id, label: g.name })),
  ]);
  readonly cityOptions = computed<FormSelectOption[]>(() => [
    { value: 0, label: 'كل المدن' },
    ...this.cities().map((c) => ({ value: c.id, label: c.name })),
  ]);

  readonly hasFilters = computed(
    () => !!this.search().trim() || !!this.governmentId() || !!this.cityId(),
  );

  private readonly _governmentNames = computed(
    () => new Map(this.governments().map((g) => [g.id, g.name])),
  );
  private readonly _cityNames = computed(() => new Map(this.cities().map((c) => [c.id, c.name])));

  readonly rows = computed<AdminDeletedRestaurantRow[]>(() =>
    this.menus().map((menu) => ({
      menu,
      logoUrl: resolveAdminFileUrl(menu.logoURL),
      coverUrl: resolveAdminFileUrl(menu.coverURL),
      hours: formatWorkingHours(menu.fromTime, menu.toTime),
      location: [this._governmentNames().get(menu.governmentId), this._cityNames().get(menu.cityId)]
        .filter(Boolean)
        .join(' - '),
      createdLabel: this.formatDate(menu.createdDate),
    })),
  );

  readonly pageItems = computed<number[]>(() => {
    const total = this.totalPages();
    const current = this.page();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

    const pages = new Set([1, total, current, current - 1, current + 1]);
    const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
    const result: number[] = [];
    sorted.forEach((p, i) => {
      if (i > 0 && p - sorted[i - 1] > 1) result.push(0);
      result.push(p);
    });
    return result;
  });

  readonly rangeLabel = computed(() => {
    const count = this.totalCount();
    if (count === 0) return '';
    const from = (this.page() - 1) * PAGE_SIZE + 1;
    const to = Math.min(this.page() * PAGE_SIZE, count);
    return `${from}–${to} من ${count}`;
  });

  private readonly _searchChanges = new Subject<void>();
  private _request?: Subscription;

  constructor() {
    this._searchChanges
      .pipe(debounceTime(400), takeUntilDestroyed())
      .subscribe(() => this.goToPage(1));
    inject(DestroyRef).onDestroy(() => this._request?.unsubscribe());
  }

  ngOnInit(): void {
    this._commonData.getGovernments().subscribe({
      next: (list) => this.governments.set(list ?? []),
      error: (err) => console.error('Failed to load governments:', err),
    });
    this.load();
  }

  // ---------- Filters ----------
  onSearch(value: string): void {
    this.search.set(value);
    this._searchChanges.next();
  }

  onGovernmentChange(id: number | null): void {
    this.governmentId.set(id ? Number(id) : null);
    this.cityId.set(null);
    this.cities.set([]);
    if (id) {
      this._commonData.getCitiesByGovernmentId(Number(id)).subscribe({
        next: (list) => this.cities.set(list ?? []),
        error: (err) => console.error('Failed to load cities:', err),
      });
    }
    this.goToPage(1);
  }

  onCityChange(id: number | null): void {
    this.cityId.set(id ? Number(id) : null);
    this.goToPage(1);
  }

  clearFilters(): void {
    this.search.set('');
    this.governmentId.set(null);
    this.cityId.set(null);
    this.cities.set([]);
    this.goToPage(1);
  }

  // ---------- Paging & Load ----------
  goToPage(page: number): void {
    const target = Math.min(Math.max(page, 1), Math.max(this.totalPages(), 1));
    this.page.set(target);
    this.load();
  }

  load(): void {
    this._request?.unsubscribe();
    this.isLoading.set(true);
    this.error.set(null);

    this._request = this._restaurantsService
      .getDeletedMenus({
        pageNumber: this.page(),
        pageSize: PAGE_SIZE,
        searchValue: this.search(),
        governmentId: this.governmentId(),
        cityId: this.cityId(),
      })
      .subscribe({
        next: (res) => {
          this.menus.set(res.items);
          this.totalCount.set(res.totalCount);
          this.totalPages.set(Math.max(res.totalPages, 1));
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load deleted restaurants:', err);
          this.isLoading.set(false);
          this.error.set('تعذر تحميل المطاعم المحذوفة');
        },
      });
  }

  // ---------- Restore ----------
  askRestore(menu: AdminDeletedMenu): void {
    if (this.restoringId() !== null) return;
    this.pendingRestore.set(menu);
  }

  confirmRestore(): void {
    const menu = this.pendingRestore();
    if (!menu || this.restoringId() !== null) return;

    this.restoringId.set(menu.id);
    this._restaurantsService.restoreMenu(menu.id).subscribe({
      next: () => {
        this.restoringId.set(null);
        this.pendingRestore.set(null);
        this._toast.success('تم استعادة المطعم بنجاح');
        const lastOnPage = this.menus().length === 1 && this.page() > 1;
        this.goToPage(lastOnPage ? this.page() - 1 : this.page());
      },
      error: (err) => {
        console.error('Failed to restore restaurant:', err);
        this.restoringId.set(null);
        this.pendingRestore.set(null);
        this._toast.error(err?.error?.message || 'تعذر استعادة المطعم');
      },
    });
  }

  visitsLabel(count: number | null | undefined): string {
    return COMPACT_NUMBER.format(count ?? 0);
  }

  onImageError(event: Event, fallback: string): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith(fallback)) {
      img.src = fallback;
    }
  }

  private formatDate(raw: string): string {
    const d = new Date(raw);
    if (isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(d);
  }
}
