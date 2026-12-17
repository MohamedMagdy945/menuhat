import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { USER_TYPES } from '../../../../../core/constants/user-types.constants';
import { ToastService } from '../../../../../core/services/toast.service';
import { ConfirmModalComponent } from '../../../../../shared/components/confirm-modal/confirm-modal.component';
import { RestaurantOrdersSectionComponent } from '../../../restaurants/components/restaurant-orders-section/restaurant-orders-section.component';
import { AdminMenu } from '../../../restaurants/models/admin-menu.model';
import { AdminDetailSection } from '../../../restaurants/models/admin-detail-section.model';
import { resolveAdminFileUrl } from '../../../utils/admin-file-url';
import { resolveRestaurantOpen } from '../../../../../shared/utils/restaurant-open-status';
import { AdminUsersService } from '../../admin-users.service';
import {
  ADMIN_USER_TYPE_CLASSES,
  ADMIN_USER_TYPE_FALLBACK_CLASS,
  ADMIN_USER_TYPE_LABELS,
  isAdminUserPhotoPath,
  toAdminUserInitials,
} from '../../admin-user-type.constants';
import { AdminUser } from '../../models/admin-user.model';
import { AdminUserMenuRow } from '../../models/admin-user-menu-row.model';

/**
 * Admin user details — `/admin/users/:id`.
 * GET /Admin/GetUserById/{id}, then GET /Admin/GetAllMenu?SortField=id&UserId for every user: the
 * restaurants section shows for owners (with an empty state) and for anyone who owns one.
 * Orders: app-restaurant-orders-section with [userId] → GET /Admin/GetAllOrders?UserId.
 */
@Component({
  selector: 'app-admin-user-details',
  imports: [RouterLink, DecimalPipe, ConfirmModalComponent, RestaurantOrdersSectionComponent],
  templateUrl: './user-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUserDetailsComponent {
  private readonly _usersService = inject(AdminUsersService);
  private readonly _toast = inject(ToastService);
  private readonly _router = inject(Router);

  readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  readonly emptyLabel = 'فارغ';

  readonly user = signal<AdminUser | null>(null);
  readonly isLoading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notFound = signal(false);
  readonly photoBroken = signal(false);

  readonly menus = signal<AdminMenu[]>([]);
  readonly menusLoading = signal(false);

  readonly confirmDelete = signal(false);
  readonly deleting = signal(false);

  readonly isOwner = computed(() => Number(this.user()?.userTypeId) === USER_TYPES.owner);
  /** Restaurants section: every owner (even without a restaurant) and anyone who owns one. */
  readonly showMenus = computed(
    () => this.isOwner() || (!this.menusLoading() && this.menus().length > 0),
  );

  readonly name = computed(() => {
    const u = this.user();
    return u?.fullName?.trim() || u?.username?.trim() || this.emptyLabel;
  });
  readonly initials = computed(() => toAdminUserInitials(this.name()));
  readonly photoUrl = computed(() => {
    const path = this.user()?.photoURL;
    return this.photoBroken() || !isAdminUserPhotoPath(path) ? '' : resolveAdminFileUrl(path);
  });
  readonly typeLabel = computed(
    () => ADMIN_USER_TYPE_LABELS[this.user()?.userTypeId ?? 0] ?? 'غير محدد',
  );
  readonly typeClass = computed(
    () => ADMIN_USER_TYPE_CLASSES[this.user()?.userTypeId ?? 0] ?? ADMIN_USER_TYPE_FALLBACK_CLASS,
  );
  readonly location = computed(() => {
    const u = this.user();
    return u ? [u.government_Ar, u.city_Ar].filter(Boolean).join(' - ') : '';
  });

  readonly sections = computed<AdminDetailSection[]>(() => {
    const u = this.user();
    if (!u) return [];
    return [
      {
        title: 'بيانات التواصل',
        icon: 'contact_phone',
        fields: [
          { label: 'رقم الهاتف', value: clean(u.mobile), ltr: true },
          { label: 'البريد الإلكتروني', value: clean(u.email), ltr: true },
          { label: 'المحافظة', value: clean(u.government_Ar) },
          { label: 'المدينة', value: clean(u.city_Ar) },
          { label: 'العنوان', value: clean(u.address), wide: true },
        ],
      },
      {
        title: 'بيانات الحساب',
        icon: 'manage_accounts',
        fields: [
          { label: 'رقم المستخدم', value: `#${u.id}`, ltr: true },
          { label: 'اسم المستخدم', value: clean(u.username), ltr: true },
          { label: 'نوع الحساب', value: this.typeLabel() },
          { label: 'صلاحية مدير', value: u.isAdmin ? 'نعم' : 'لا' },
          { label: 'تاريخ التسجيل', value: formatDate(u.insertDate) },
          { label: 'آخر تعديل', value: formatDate(u.lastModifiedDate) },
        ],
      },
    ];
  });

  readonly menuRows = computed<AdminUserMenuRow[]>(() =>
    this.menus().map((m) => ({
      menuId: m.menuId ?? (m as AdminMenu & { id?: number }).id ?? 0,
      name: m.clientName?.trim() || this.emptyLabel,
      serial: m.serial ?? '',
      logoUrl: resolveAdminFileUrl(m.logoURL),
      isOpen: resolveRestaurantOpen(m),
      isVisable: m.isVisable ?? null,
      visitsCount: m.visitsCount ?? 0,
    })),
  );

  readonly deleteMessage = computed(
    () => `هل أنت متأكد من حذف المستخدم "${this.name()}"؟ لا يمكن التراجع عن هذا الإجراء.`,
  );

  constructor() {
    this.load();
  }

  load(): void {
    if (!Number.isInteger(this.id) || this.id <= 0) {
      this.isLoading.set(false);
      this.notFound.set(true);
      return;
    }
    this.isLoading.set(true);
    this.error.set(null);
    this.notFound.set(false);

    this._usersService.getUserById(this.id).subscribe({
      next: (user) => {
        this.isLoading.set(false);
        if (!user) {
          this.notFound.set(true);
          return;
        }
        this.photoBroken.set(false);
        this.user.set(user);
        // Always ask: the user type alone does not tell whether a restaurant exists.
        this.loadMenus();
      },
      error: (err) => {
        console.error('Failed to load user:', err);
        this.isLoading.set(false);
        if (err?.status === 404) this.notFound.set(true);
        else this.error.set('تعذر تحميل بيانات المستخدم');
      },
    });
  }

  private loadMenus(): void {
    this.menus.set([]);
    this.menusLoading.set(true);
    this._usersService.getMenusOfUser(this.id).subscribe({
      next: (list) => {
        this.menus.set(list);
        this.menusLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load user menus:', err);
        this.menusLoading.set(false);
      },
    });
  }

  openMenu(menuId: number): void {
    if (menuId) this._router.navigate(['/admin/restaurants/menu', menuId, 'edit']);
  }

  deleteUser(): void {
    if (this.deleting()) return;
    this.deleting.set(true);
    this._usersService.deleteUser(this.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmDelete.set(false);
        this._toast.success('تم حذف المستخدم');
        this._router.navigate(['/admin/users']);
      },
      error: (err) => {
        console.error('Failed to delete user:', err);
        this.deleting.set(false);
        this.confirmDelete.set(false);
        this._toast.error(err?.error?.message?.value || err?.error?.message || 'تعذر حذف المستخدم');
      },
    });
  }

  onLogoError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith('/images/default.png')) img.src = '/images/default.png';
  }
}

function clean(value: string | null | undefined): string | null {
  const v = value?.trim();
  return v && v !== 'string' ? v : null;
}

function formatDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const d = new Date(raw);
  if (isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' }).format(d);
}
