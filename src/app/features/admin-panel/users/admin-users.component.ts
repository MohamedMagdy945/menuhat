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
import { Subject, Subscription, debounceTime } from 'rxjs';
import { USER_TYPES } from '../../../core/constants/user-types.constants';
import { ToastService } from '../../../core/services/toast.service';
import { SearchInputComponent } from '../../../shared/components/search-input/search-input.component';
import { ConfirmModalComponent } from '../restaurants/modals/confirm-modal/confirm-modal.component';
import { resolveAdminFileUrl } from '../utils/admin-file-url';
import { AdminUsersService } from './admin-users.service';
import { AdminUser } from './models/admin-user.model';
import { AdminUserRow } from './models/admin-user-row.model';
import { AdminUserTypeOption } from './models/admin-user-type-option.model';

const PAGE_SIZE = 20;

const TYPE_LABELS: Record<number, string> = {
  [USER_TYPES.owner]: 'صاحب مطعم',
  [USER_TYPES.admin]: 'مدير',
  [USER_TYPES.customer]: 'عميل',
};

const TYPE_CLASSES: Record<number, string> = {
  [USER_TYPES.owner]: 'bg-orange-50 text-orange-700 border-orange-100',
  [USER_TYPES.admin]: 'bg-violet-50 text-violet-700 border-violet-100',
  [USER_TYPES.customer]: 'bg-sky-50 text-sky-700 border-sky-100',
};

/** Admin users list — GET /Admin/GetUsers (search, user-type filter, paging, delete). */
@Component({
  selector: 'app-admin-users',
  imports: [SearchInputComponent, DecimalPipe, DatePipe, ConfirmModalComponent],
  templateUrl: './admin-users.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUsersComponent {
  private readonly _usersService = inject(AdminUsersService);
  private readonly _toast = inject(ToastService);

  readonly typeOptions: AdminUserTypeOption[] = [
    { id: null, label: 'الكل' },
    { id: USER_TYPES.owner, label: 'أصحاب المطاعم' },
    { id: USER_TYPES.customer, label: 'العملاء' },
    { id: USER_TYPES.admin, label: 'المديرون' },
  ];

  readonly users = signal<AdminUser[]>([]);
  readonly itemsCount = signal(0);
  readonly totalPages = signal(1);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);

  readonly page = signal(1);
  readonly search = signal('');
  readonly userTypeId = signal<number | null>(null);

  /** Ids whose photo failed to load — they fall back to initials. */
  readonly brokenPhotos = signal<ReadonlySet<number>>(new Set());

  readonly deletingId = signal<number | null>(null);
  readonly pendingDelete = signal<AdminUser | null>(null);
  readonly deleteMessage = computed(
    () =>
      `هل أنت متأكد من حذف المستخدم "${this.pendingDelete()?.fullName ?? ''}"؟ لا يمكن التراجع عن هذا الإجراء.`,
  );

  readonly hasFilters = computed(() => !!this.search().trim() || this.userTypeId() !== null);

  readonly rows = computed<AdminUserRow[]>(() => {
    const broken = this.brokenPhotos();
    return this.users().map((u) => {
      const name = u.fullName?.trim() || u.username?.trim() || 'فارغ';
      const location = [u.government_Ar, u.city_Ar].filter(Boolean).join(' - ');
      const typeId = u.userTypeId ?? 0;
      return {
        id: u.id,
        name,
        username: u.username?.trim() || null,
        initials: toInitials(name),
        photoUrl:
          broken.has(u.id) || !isPhotoPath(u.photoURL) ? '' : resolveAdminFileUrl(u.photoURL),
        mobile: u.mobile?.trim() || null,
        email: u.email?.trim() || null,
        location: location || null,
        typeLabel: TYPE_LABELS[typeId] ?? 'غير محدد',
        typeClass: TYPE_CLASSES[typeId] ?? 'bg-slate-50 text-slate-600 border-slate-100',
        insertDate: u.insertDate,
      };
    });
  });

  /** Page numbers to show; 0 marks a gap ("…"). */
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
    const count = this.itemsCount();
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

    this.load();
  }

  onSearch(value: string): void {
    this.search.set(value);
    this._searchChanges.next();
  }

  setType(id: number | null): void {
    if (this.userTypeId() === id) return;
    this.userTypeId.set(id);
    this.goToPage(1);
  }

  clearFilters(): void {
    this.search.set('');
    this.userTypeId.set(null);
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

    this._request = this._usersService
      .getUsers({
        pageNumber: this.page(),
        pageSize: PAGE_SIZE,
        searchValue: this.search(),
        userTypeId: this.userTypeId(),
      })
      .subscribe({
        next: (res) => {
          this.users.set(res.items);
          this.itemsCount.set(res.itemsCount);
          this.totalPages.set(Math.max(res.totalPages, 1));
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load users:', err);
          this.isLoading.set(false);
          this.error.set('تعذر تحميل المستخدمين');
        },
      });
  }

  onPhotoError(id: number): void {
    this.brokenPhotos.update((set) => new Set(set).add(id));
  }

  askDelete(id: number): void {
    if (this.deletingId() !== null) return;
    this.pendingDelete.set(this.users().find((u) => u.id === id) ?? null);
  }

  confirmDelete(): void {
    const user = this.pendingDelete();
    if (!user || this.deletingId() !== null) return;

    this.deletingId.set(user.id);
    this._usersService.deleteUser(user.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.pendingDelete.set(null);
        this._toast.success('تم حذف المستخدم');
        const lastOnPage = this.users().length === 1 && this.page() > 1;
        this.goToPage(lastOnPage ? this.page() - 1 : this.page());
      },
      error: (err) => {
        console.error('Failed to delete user:', err);
        this.deletingId.set(null);
        this.pendingDelete.set(null);
        this._toast.error(err?.error?.message?.value || err?.error?.message || 'تعذر حذف المستخدم');
      },
    });
  }
}

/** The backend stores placeholder values such as "string" — only real paths are images. */
function isPhotoPath(path: string | null | undefined): boolean {
  const value = path?.trim();
  return !!value && value !== 'string' && (value.includes('/') || value.includes('.'));
}

function toInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}
