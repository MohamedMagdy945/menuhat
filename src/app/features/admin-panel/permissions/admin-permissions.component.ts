import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { forkJoin, Subscription } from 'rxjs';
import { USER_TYPES } from '../../../core/constants/user-types.constants';
import { ToastService } from '../../../core/services/toast.service';
import { UserDataService } from '../../../core/services/userData.service';
import { SearchInputComponent } from '../../../shared/components/search-input/search-input.component';
import { toAdminUserInitials } from '../users/admin-user-type.constants';
import { AdminUsersService } from '../users/admin-users.service';
import { AdminUser } from '../users/models/admin-user.model';
import { ADMIN_PERMISSION_COLUMNS } from './admin-permission-columns.constants';
import { AdminPermissionsService } from './admin-permissions.service';
import { AdminMenuPermission } from './models/admin-menu-permission.model';
import { AdminPermission } from './models/admin-permission.model';
import { AdminPermissionAction } from './models/admin-permission-action.model';

/** Enough to list every admin account at once (there are only a handful). */
const ADMINS_PAGE_SIZE = 100;

/**
 * Super admin only: pick an admin account and set its permissions on each Menuhat admin
 * section (UsersPermissions/GetAllPermission) — open / read / insert / update / delete / print.
 */
@Component({
  selector: 'app-admin-permissions',
  imports: [SearchInputComponent],
  templateUrl: './admin-permissions.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminPermissionsComponent {
  private readonly _permissionsService = inject(AdminPermissionsService);
  private readonly _usersService = inject(AdminUsersService);
  private readonly _toast = inject(ToastService);
  private readonly _userData = inject(UserDataService);

  readonly columns = ADMIN_PERMISSION_COLUMNS;

  // ---------- Admin accounts ----------
  readonly admins = signal<AdminUser[]>([]);
  readonly sections = signal<AdminPermission[]>([]);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);
  readonly search = signal('');

  readonly currentUserId = computed(() => this._userData.currentUser()?.id ?? null);

  readonly filteredAdmins = computed(() => {
    const term = this.search().trim().toLowerCase();
    if (!term) return this.admins();
    return this.admins().filter((u) =>
      [u.fullName, u.username, u.mobile, u.email, String(u.id)].some((v) =>
        v?.toLowerCase().includes(term),
      ),
    );
  });

  // ---------- Selected admin ----------
  readonly selectedId = signal<number | null>(null);
  readonly selectedAdmin = computed(
    () => this.admins().find((u) => u.id === this.selectedId()) ?? null,
  );
  readonly draft = signal<AdminMenuPermission[]>([]);
  private readonly _saved = signal('');
  readonly isPermsLoading = signal(false);
  readonly permsError = signal<string | null>(null);
  readonly isSaving = signal(false);

  readonly isDirty = computed(() => JSON.stringify(this.draft()) !== this._saved());
  readonly grantedCount = computed(
    () => this.draft().filter((row) => this.columns.every((c) => row[c.key])).length,
  );
  readonly isAllGranted = computed(
    () => this.draft().length > 0 && this.grantedCount() === this.draft().length,
  );

  private _permsRequest?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this._permsRequest?.unsubscribe());
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.error.set(null);

    forkJoin({
      admins: this._usersService.getUsers({
        pageNumber: 1,
        pageSize: ADMINS_PAGE_SIZE,
        userTypeId: USER_TYPES.admin,
      }),
      sections: this._permissionsService.getAllPermissions(),
    }).subscribe({
      next: ({ admins, sections }) => {
        this.admins.set(admins.items);
        this.sections.set(sections);
        this.isLoading.set(false);
        const selected = this.selectedId();
        if (selected !== null && admins.items.some((u) => u.id === selected)) {
          this.selectAdmin(selected, true);
        }
      },
      error: (err) => {
        console.error('Failed to load admins / permissions:', err);
        this.isLoading.set(false);
        this.error.set('تعذر تحميل المديرين والصلاحيات');
      },
    });
  }

  initials(user: AdminUser): string {
    return toAdminUserInitials(this.displayName(user));
  }

  displayName(user: AdminUser): string {
    return user.fullName?.trim() || user.username?.trim() || `#${user.id}`;
  }

  selectAdmin(id: number, force = false): void {
    if (!force && this.selectedId() === id) return;
    this.selectedId.set(id);
    this._permsRequest?.unsubscribe();
    this.isPermsLoading.set(true);
    this.permsError.set(null);
    this.draft.set([]);

    this._permsRequest = this._permissionsService.getUserPermissions(id).subscribe({
      next: (perms) => {
        // One row per Menuhat section; the user's other-system permissions are not shown.
        const rows = this.sections().map<AdminMenuPermission>((section) => {
          const saved = perms.find((p) => p.menuId === section.id);
          return {
            menuId: section.id,
            caption: section.caption,
            open: saved?.open ?? false,
            read: saved?.read ?? false,
            insert: saved?.insert ?? false,
            update: saved?.update ?? false,
            delete: saved?.delete ?? false,
            print: saved?.print ?? false,
          };
        });
        this.draft.set(rows);
        this._saved.set(JSON.stringify(rows));
        this.isPermsLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load user permissions:', err);
        this.isPermsLoading.set(false);
        this.permsError.set('تعذر تحميل صلاحيات المستخدم');
      },
    });
  }

  isRowGranted(row: AdminMenuPermission): boolean {
    return this.columns.every((c) => row[c.key]);
  }

  isColumnGranted(key: AdminPermissionAction): boolean {
    return this.draft().length > 0 && this.draft().every((row) => row[key]);
  }

  toggle(menuId: number, key: AdminPermissionAction): void {
    this.draft.update((rows) =>
      rows.map((row) => (row.menuId === menuId ? { ...row, [key]: !row[key] } : row)),
    );
  }

  toggleRow(menuId: number): void {
    this.draft.update((rows) =>
      rows.map((row) =>
        row.menuId === menuId ? this._withAll(row, !this.isRowGranted(row)) : row,
      ),
    );
  }

  toggleColumn(key: AdminPermissionAction): void {
    const value = !this.isColumnGranted(key);
    this.draft.update((rows) => rows.map((row) => ({ ...row, [key]: value })));
  }

  toggleAll(): void {
    const value = !this.isAllGranted();
    this.draft.update((rows) => rows.map((row) => this._withAll(row, value)));
  }

  reset(): void {
    if (this._saved()) this.draft.set(JSON.parse(this._saved()));
  }

  save(): void {
    const userId = this.selectedId();
    if (userId === null || this.isSaving() || !this.isDirty()) return;

    const perms = this.draft();
    this.isSaving.set(true);
    this._permissionsService.saveUserPermissions({ userId, perms }).subscribe({
      next: () => {
        this.isSaving.set(false);
        this._saved.set(JSON.stringify(perms));
        this._toast.success('تم حفظ الصلاحيات');
      },
      error: (err) => {
        console.error('Failed to save permissions:', err);
        this.isSaving.set(false);
        this._toast.error(
          err?.error?.message?.value || err?.error?.message || 'تعذر حفظ الصلاحيات',
        );
      },
    });
  }

  private _withAll(row: AdminMenuPermission, value: boolean): AdminMenuPermission {
    return {
      ...row,
      open: value,
      read: value,
      insert: value,
      update: value,
      delete: value,
      print: value,
    };
  }
}
