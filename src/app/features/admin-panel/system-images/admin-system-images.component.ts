import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subject, Subscription, debounceTime } from 'rxjs';
import { ToastService } from '../../../core/services/toast.service';
import { SearchInputComponent } from '../../../shared/components/search-input/search-input.component';
import { apiErrorMessage } from '../restaurants/restaurant-form.utils';
import { AdminSystemImagesService } from './admin-system-images.service';
import { AdminSystemImage } from './models/admin-system-image.model';

const PAGE_SIZE = 24;
const MAX_EXCEL_MB = 10;

/**
 * System images — `/admin/system-images`: the image library products pick from by keyword.
 * GET /Admin/GetAllSystemImage?searchModel (no server paging → paged here), add page
 * (`system-images/new`), Excel import → POST /Admin/ImportCategoriesImages (multipart `file`).
 */
@Component({
  selector: 'app-admin-system-images',
  imports: [SearchInputComponent, DecimalPipe, RouterLink],
  templateUrl: './admin-system-images.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminSystemImagesComponent {
  private readonly _service = inject(AdminSystemImagesService);
  private readonly _toast = inject(ToastService);

  readonly images = signal<AdminSystemImage[]>([]);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);
  readonly search = signal('');
  readonly page = signal(1);
  /** Ids whose photo failed to load. */
  readonly brokenPhotos = signal<ReadonlySet<number>>(new Set());

  // Excel import
  readonly importOpen = signal(false);
  readonly excelFile = signal<File | null>(null);
  readonly importing = signal(false);

  readonly totalPages = computed(() => Math.max(Math.ceil(this.images().length / PAGE_SIZE), 1));
  readonly pageImages = computed(() => {
    const start = (Math.min(this.page(), this.totalPages()) - 1) * PAGE_SIZE;
    return this.images().slice(start, start + PAGE_SIZE);
  });
  readonly rangeLabel = computed(() => {
    const count = this.images().length;
    if (!count) return '';
    const from = (this.page() - 1) * PAGE_SIZE + 1;
    return `عرض ${from} إلى ${Math.min(from + PAGE_SIZE - 1, count)} من أصل ${count} صورة`;
  });

  private readonly _searchChanges = new Subject<void>();
  private _request?: Subscription;

  constructor() {
    this._searchChanges.pipe(debounceTime(400), takeUntilDestroyed()).subscribe(() => this.load());
    inject(DestroyRef).onDestroy(() => this._request?.unsubscribe());
    this.load();
  }

  onSearch(value: string): void {
    this.search.set(value);
    this._searchChanges.next();
  }

  load(): void {
    this._request?.unsubscribe();
    this.isLoading.set(true);
    this.error.set(null);
    this._request = this._service.getAll(this.search()).subscribe({
      next: (list) => {
        this.images.set(list);
        this.page.set(1);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load system images:', err);
        this.isLoading.set(false);
        this.error.set('تعذر تحميل صور النظام');
      },
    });
  }

  goToPage(page: number): void {
    this.page.set(Math.min(Math.max(page, 1), this.totalPages()));
  }

  onPhotoError(id: number): void {
    this.brokenPhotos.update((set) => new Set(set).add(id));
  }

  /** "a, b ،c" → ["a", "b", "c"] for the keyword chips. */
  keywords(value: string | null): string[] {
    return (value ?? '')
      .split(/[,،]/)
      .map((k) => k.trim())
      .filter(Boolean);
  }

  // ---------- Excel import ----------
  onExcelSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = '';
    if (!file) return;
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
      this._toast.warning('يرجى اختيار ملف Excel بصيغة xlsx أو xls أو csv');
      return;
    }
    if (file.size > MAX_EXCEL_MB * 1024 * 1024) {
      this._toast.warning(`حجم الملف يجب ألا يتجاوز ${MAX_EXCEL_MB} ميجابايت`);
      return;
    }
    this.excelFile.set(file);
  }

  importExcel(): void {
    const file = this.excelFile();
    if (!file || this.importing()) return;
    this.importing.set(true);
    this._service.importExcel(file).subscribe({
      next: () => {
        this.importing.set(false);
        this.excelFile.set(null);
        this.importOpen.set(false);
        this._toast.success('تم استيراد الملف بنجاح');
        this.load();
      },
      error: (err) => {
        console.error('Failed to import Excel:', err);
        this.importing.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر استيراد الملف'));
      },
    });
  }

  closeImport(): void {
    if (this.importing()) return;
    this.importOpen.set(false);
    this.excelFile.set(null);
  }
}
