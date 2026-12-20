import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, Subscription, debounceTime } from 'rxjs';
import { USER_TYPES } from '../../../../../core/constants/user-types.constants';
import { SearchInputComponent } from '../../../../../shared/components/search-input/search-input.component';
import { resolveAdminFileUrl } from '../../../utils/admin-file-url';
import {
  isAdminUserPhotoPath,
  toAdminUserInitials,
} from '../../../users/admin-user-type.constants';
import { AdminUsersService } from '../../../users/admin-users.service';
import { AdminUser } from '../../../users/models/admin-user.model';

const PAGE_SIZE = 15;

/**
 * Searchable modal to pick a restaurant owner (`userTypeId = 1`) when creating a restaurant.
 * Shows avatar/initials, full name, email, mobile and `#id` using GET /Admin/GetUsers.
 */
@Component({
  selector: 'app-owner-picker-modal',
  imports: [SearchInputComponent, DecimalPipe],
  templateUrl: './owner-picker-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class OwnerPickerModalComponent {
  private readonly _usersService = inject(AdminUsersService);

  readonly open = input(false);
  readonly selectedUserId = input<number | null>(null);

  readonly selected = output<AdminUser>();
  readonly closed = output<void>();

  readonly users = signal<AdminUser[]>([]);
  readonly itemsCount = signal(0);
  readonly totalPages = signal(1);
  readonly page = signal(1);
  readonly search = signal('');
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);
  readonly brokenPhotos = signal<ReadonlySet<number>>(new Set());

  readonly rows = computed(() => {
    const broken = this.brokenPhotos();
    return this.users().map((user) => {
      const name = user.fullName?.trim() || user.username?.trim() || `#${user.id}`;
      return {
        user,
        id: user.id,
        name,
        initials: toAdminUserInitials(name),
        photoUrl:
          broken.has(user.id) || !isAdminUserPhotoPath(user.photoURL)
            ? ''
            : resolveAdminFileUrl(user.photoURL),
        email: user.email?.trim() || null,
        mobile: user.mobile?.trim() || null,
      };
    });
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
  private _loadedOnce = false;

  constructor() {
    this._searchChanges
      .pipe(debounceTime(350), takeUntilDestroyed())
      .subscribe(() => this.goToPage(1));

    inject(DestroyRef).onDestroy(() => this._request?.unsubscribe());

    effect(() => {
      if (this.open() && !this._loadedOnce) {
        this._loadedOnce = true;
        this.load();
      }
    });
  }

  onEscape(): void {
    if (this.open()) this.closed.emit();
  }

  onSearch(value: string): void {
    this.search.set(value);
    this._searchChanges.next();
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
        userTypeId: USER_TYPES.owner,
      })
      .subscribe({
        next: (res) => {
          this.users.set(res.items);
          this.itemsCount.set(res.itemsCount);
          this.totalPages.set(Math.max(res.totalPages, 1));
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load restaurant owners:', err);
          this.isLoading.set(false);
          this.error.set('تعذر تحميل قائمة أصحاب المطاعم');
        },
      });
  }

  select(user: AdminUser): void {
    this.selected.emit(user);
    this.closed.emit();
  }

  onPhotoError(id: number): void {
    this.brokenPhotos.update((set) => new Set(set).add(id));
  }
}
