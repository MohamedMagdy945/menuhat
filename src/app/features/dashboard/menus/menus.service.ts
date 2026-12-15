import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../core/environments/environment';
import { DASHBOARD_API_ENDPOINTS } from '../../../core/constants/dashboard-api.constants';
import { MenuMainCategory } from './models/menu-main-category.model';
import { MenuSubCategory } from './models/menu-sub-category.model';
import { CreateMenuMainCategoryRequest } from './models/create-menu-main-category-request.model';
import { UpdateMenuMainCategoryRequest } from './models/update-menu-main-category-request.model';
import { DashboardService } from '../dashboard/dashboard.service';
import { OwnerRestaurantService } from '../restaurant/services/owner-restaurant.service';
import { FILES_ORIGIN } from '../../../core/constants/files.constants';

@Injectable({
  providedIn: 'root',
})
export class MenusService {
  private readonly http = inject(HttpClient);
  private readonly _dashboard = inject(DashboardService);
  private readonly _ownerRestaurant = inject(OwnerRestaurantService);
  /** The owner's restaurant serial (path of POST /MenuMainCategories/{serial}), resolved once. */
  private _restaurantSerial: string | null = null;

  // Categories signals
  readonly mainCategories = signal<MenuMainCategory[]>([]);
  readonly subCategories = signal<MenuSubCategory[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly mainCategoriesCount = computed(() => this.mainCategories().length);
  readonly subCategoriesCount = computed(() => this.subCategories().length);

  // =========================================================================
  // Image URL Helper
  // =========================================================================
  resolveImageUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;

    const baseOrigin = FILES_ORIGIN;

    // Default system images (e.g. /DefaultImages/بيتزا.png) are hosted on root origin
    if (url.startsWith('/DefaultImages') || url.startsWith('DefaultImages')) {
      const path = url.startsWith('/') ? url : `/${url}`;
      return `${baseOrigin}${path}`;
    }

    // Uploaded user media files
    const cleanPath = url.replace(/^\//, '');
    return `${environment.filesUrl}/${cleanPath}`;
  }

  // =========================================================================
  // Main Categories: GET, POST, PUT, DELETE
  // Endpoint: /api/MenuMainCategories/GetAll
  // =========================================================================

  getAllMainCategories(): Observable<MenuMainCategory[]> {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    return this.http.get<any>(DASHBOARD_API_ENDPOINTS.menuMainCategoriesGetAll).pipe(
      map((res) => {
        const raw = res?.data ?? res?.result ?? (Array.isArray(res) ? res : []);
        const list = Array.isArray(raw) ? raw : [];

        // Normalize item fields so both menuMainCategoryName & name are always populated
        return list.map((item: any): MenuMainCategory => {
          const catName = (item.menuMainCategoryName ?? item.name ?? '').trim();
          const catNameEn = (item.menuMainCategoryName_En ?? item.name_En ?? '').trim();

          return {
            ...item,
            id: Number(item.id ?? 0),
            menuMainCategoryName: catName,
            menuMainCategoryName_En: catNameEn,
            name: catName,
            name_En: catNameEn,
            photoURL: item.photoURL ?? null,
          };
        });
      }),
      tap({
        next: (items) => {
          this.mainCategories.set(items);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(
            err?.error?.message || err?.message || 'فشل في تحميل الأقسام الرئيسية',
          );
        },
      }),
      catchError(() => {
        this.isLoading.set(false);
        return of([]);
      }),
    );
  }

  /** Restaurant id from GET /Dashboard → GET /ClientsMenus/{id} → `serial` (cached). */
  resolveRestaurantSerial(): Observable<string | null> {
    if (this._restaurantSerial) return of(this._restaurantSerial);
    return this._dashboard.resolveRestaurantId().pipe(
      switchMap((id) => (id ? this._ownerRestaurant.getRestaurant(id) : of(null))),
      map((restaurant) => {
        const serial = restaurant?.serial?.toString().trim();
        if (serial) this._restaurantSerial = serial;
        return serial || null;
      }),
      catchError(() => of(null)),
    );
  }

  /** «إضافة قسم رئيسي» — POST /MenuMainCategories/{restaurantSerial} (MenuMainCategoryDTO), then reloads the list. */
  createMainCategory(payload: {
    name: string;
    name_En?: string;
    description?: string;
    description_En?: string;
    /** Data URL (`data:image/…;base64,…`) of the optional category photo. */
    photoDataUrl?: string | null;
  }): Observable<any> {
    this.isSaving.set(true);
    this.errorMessage.set(null);

    const arabicName = payload.name.trim();
    const body: CreateMenuMainCategoryRequest = {
      id: 0,
      name: arabicName,
      name_En: payload.name_En?.trim() || arabicName,
      // No photo = { base64String: null }; a bare `null` makes the backend fail with a 500.
      photoURL: { base64String: payload.photoDataUrl || null },
      description: payload.description?.trim() ?? '',
      description_En: payload.description_En?.trim() ?? '',
    };

    return this.resolveRestaurantSerial().pipe(
      switchMap((serial) =>
        serial
          ? this.http.post<any>(
              `${DASHBOARD_API_ENDPOINTS.menuMainCategories}/${encodeURIComponent(serial)}`,
              body,
            )
          : throwError(() => ({ error: { message: 'تعذر تحديد المطعم، أعد تحميل الصفحة' } })),
      ),
      tap({
        next: () => {
          this.isSaving.set(false);
          this.getAllMainCategories().subscribe();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.message || err?.message || 'فشل في إضافة القسم');
        },
      }),
    );
  }

  /**
   * PUT /MenuMainCategories/{id}. `photo`: undefined = keep the current photo (key left out),
   * a data URL = replace it, null = remove it.
   */
  updateMainCategory(
    id: number,
    payload: {
      name: string;
      name_En?: string;
      description?: string;
      description_En?: string;
      catOrder?: number;
      photo?: string | null;
    },
  ): Observable<any> {
    this.isSaving.set(true);
    this.errorMessage.set(null);

    const arabicName = payload.name.trim();
    const body: UpdateMenuMainCategoryRequest = {
      id,
      name: arabicName,
      name_En: payload.name_En?.trim() || arabicName,
      description: payload.description?.trim() ?? '',
      description_En: payload.description_En?.trim() ?? '',
      catOrder: payload.catOrder ?? 0,
    };
    if (payload.photo !== undefined) body.photoURL = { base64String: payload.photo };

    return this.http.put<any>(`${DASHBOARD_API_ENDPOINTS.menuMainCategories}/${id}`, body).pipe(
      tap({
        next: () => {
          this.isSaving.set(false);
          this.getAllMainCategories().subscribe();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.message || err?.message || 'فشل في تعديل القسم');
        },
      }),
    );
  }

  deleteMainCategory(id: number): Observable<any> {
    this.isSaving.set(true);
    this.errorMessage.set(null);

    return this.http.delete<any>(`${DASHBOARD_API_ENDPOINTS.menuMainCategories}/${id}`).pipe(
      tap({
        next: () => {
          this.isSaving.set(false);
          this.getAllMainCategories().subscribe();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.message || err?.message || 'فشل في حذف القسم');
        },
      }),
    );
  }

  // =========================================================================
  // Sub Categories: GET, POST, PUT, DELETE
  // Endpoint: /api/MenuSubCategories/GetAll
  // =========================================================================

  getAllSubCategories(menuCategoryId?: number | null): Observable<MenuSubCategory[]> {
    this.isLoading.set(true);
    const targetId = Number(menuCategoryId || 1);
    const params = new HttpParams().set('menuCategoryId', targetId.toString());

    return this.http.get<any>(DASHBOARD_API_ENDPOINTS.menuSubCategoriesGetAll, { params }).pipe(
      map((res) => {
        const raw = res?.data ?? res?.result ?? (Array.isArray(res) ? res : []);
        const list = Array.isArray(raw) ? raw : [];

        return list.map((item: any): MenuSubCategory => ({
          ...item,
          id: Number(item.id ?? 0),
          name: (item.menuSubCategoryName ?? item.name ?? '').trim(),
          name_En: (item.menuSubCategoryName_En ?? item.name_En ?? '').trim(),
          menuSubCategoryName: (item.menuSubCategoryName ?? item.name ?? '').trim(),
          menuSubCategoryName_En: (item.menuSubCategoryName_En ?? item.name_En ?? '').trim(),
          menuCategoryId: Number(item.menuCategoryId ?? targetId),
          menuMainCategoryId: Number(item.menuMainCategoryId ?? item.menuCategoryId ?? targetId),
        }));
      }),
      tap({
        next: (items) => {
          this.subCategories.set(items);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        },
      }),
      catchError(() => of([])),
    );
  }

  createSubCategory(payload: {
    name: string;
    menuMainCategoryId: number;
    name_En?: string;
    [key: string]: any;
  }): Observable<any> {
    this.isSaving.set(true);
    const body = {
      ...payload,
      menuSubCategoryName: payload.name.trim(),
      name: payload.name.trim(),
      menuMainCategoryId: payload.menuMainCategoryId,
      menuSubCategoryName_En: payload.name_En?.trim() || '',
      name_En: payload.name_En?.trim() || '',
    };

    return this.http.post<any>(DASHBOARD_API_ENDPOINTS.menuSubCategories, body).pipe(
      tap({
        next: () => {
          this.isSaving.set(false);
          this.getAllSubCategories().subscribe();
        },
        error: () => {
          this.isSaving.set(false);
        },
      }),
    );
  }

  deleteSubCategory(id: number): Observable<any> {
    this.isSaving.set(true);
    return this.http.delete<any>(`${DASHBOARD_API_ENDPOINTS.menuSubCategories}/${id}`).pipe(
      tap({
        next: () => {
          this.isSaving.set(false);
          this.getAllSubCategories().subscribe();
        },
        error: () => {
          this.isSaving.set(false);
        },
      }),
    );
  }
}
