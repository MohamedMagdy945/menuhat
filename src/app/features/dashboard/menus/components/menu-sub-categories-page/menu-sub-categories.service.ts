import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../../../core/environments/environment';
import { DASHBOARD_API_ENDPOINTS } from '../../../../../core/constants/dashboard-api.constants';
import { MenuSubCategory } from '../../models/menu-sub-category.model';
import { CreateSubCategoryDto } from '../../models/create-sub-category-dto.model';
import { CreateMenuSubCategoryRequest } from '../../models/create-menu-sub-category-request.model';
import { UpdateMenuSubCategoryRequest } from '../../models/update-menu-sub-category-request.model';
import { MenusService } from '../../menus.service';
import { FILES_ORIGIN } from '../../../../../core/constants/files.constants';
@Injectable({
  providedIn: 'root',
})
export class MenuSubCategoriesService {
  private readonly http = inject(HttpClient);
  private readonly _menus = inject(MenusService);

  readonly subCategories = signal<MenuSubCategory[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  /** Main category whose sub-categories are loaded (GetAll always needs one). */
  readonly selectedCategoryId = signal<number | null>(null);

  // =========================================================================
  // Image URL Resolver
  // =========================================================================
  resolveImageUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;

    const baseOrigin = FILES_ORIGIN;

    // Default Images (e.g. /DefaultImages/شاورما.png)
    if (url.startsWith('/DefaultImages') || url.startsWith('DefaultImages')) {
      const path = url.startsWith('/') ? url : `/${url}`;
      return `${baseOrigin}${path}`;
    }

    // Uploaded Media (e.g. /MenuSubCategories/cd2ce632-...png)
    const cleanPath = url.replace(/^\//, '');
    return `${environment.filesUrl}/${cleanPath}`;
  }

  // =========================================================================
  // GET: /api/MenuSubCategories/GetAll?menuCategoryId=1
  // =========================================================================
  getAllSubCategories(menuCategoryId: number | null): Observable<MenuSubCategory[]> {
    const targetId = Number(menuCategoryId) || 0;
    this.selectedCategoryId.set(targetId || null);
    this.errorMessage.set(null);
    if (!targetId) {
      this.subCategories.set([]);
      this.isLoading.set(false);
      return of([]);
    }
    this.isLoading.set(true);

    const params = new HttpParams()
      .set('menuCategoryId', targetId.toString())
      .set('MenuCategoryId', targetId.toString());

    return this.http.get<any>(DASHBOARD_API_ENDPOINTS.menuSubCategoriesGetAll, { params }).pipe(
      map((res) => {
        const raw = res?.data ?? res?.result ?? (Array.isArray(res) ? res : []);
        const list = Array.isArray(raw) ? raw : [];

        return list.map((item: any): MenuSubCategory => {
          const subName = (item.menuSubCategoryName ?? item.name ?? '').trim();
          const subNameEn = (item.menuSubCategoryName_En ?? item.name_En ?? '').trim();
          const parentName = (item.menuCategoryName ?? item.mainCategoryName ?? '').trim();

          return {
            ...item,
            id: Number(item.id ?? 0),
            menuSubCategoryName: subName,
            menuSubCategoryName_En: subNameEn,
            name: subName,
            name_En: subNameEn,
            menuCategoryName: parentName,
            mainCategoryName: parentName,
            menuCategoryId: Number(item.menuCategoryId ?? item.menuMainCategoryId ?? 0),
            photoURL: item.photoURL ?? null,
          };
        });
      }),
      tap({
        next: (items) => {
          this.subCategories.set(items);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(
            err?.error?.message || err?.message || 'فشل في تحميل الأقسام الفرعية',
          );
        },
      }),
      catchError(() => {
        this.isLoading.set(false);
        return of([]);
      }),
    );
  }

  // =========================================================================
  // POST: /api/MenuSubCategories/{restaurantSerial}
  // =========================================================================
  /**
   * «إضافة قسم فرعي» — POST /MenuSubCategories/{restaurantSerial} (MenuSubCategoryDTO):
   * { id: 0, name, name_En, menuCategoryId, description, description_En, catOrder, photoURL }.
   */
  createSubCategory(payload: CreateSubCategoryDto): Observable<any> {
    this.isSaving.set(true);
    this.errorMessage.set(null);

    const name = payload.name.trim();
    const photo = payload.photoBase64 || payload.photoURL?.base64String || null;
    const body: CreateMenuSubCategoryRequest = {
      id: 0,
      name,
      name_En: payload.name_En?.trim() || name,
      menuCategoryId: Number(payload.menuCategoryId),
      description: payload.description?.trim() ?? '',
      description_En: payload.description_En?.trim() ?? '',
      catOrder: payload.catOrder ?? 0,
      // No photo = { base64String: null }; a bare `null` makes the backend fail with a 500.
      photoURL: { base64String: photo },
    };

    return this._menus.resolveRestaurantSerial().pipe(
      switchMap((serial) =>
        serial
          ? this.http.post<any>(
              `${DASHBOARD_API_ENDPOINTS.menuSubCategories}/${encodeURIComponent(serial)}`,
              body,
            )
          : throwError(() => ({ error: { message: 'تعذر تحديد المطعم، أعد تحميل الصفحة' } })),
      ),
      tap({
        next: () => {
          this.isSaving.set(false);
          // Show the main category the new sub-category was added to.
          this.getAllSubCategories(body.menuCategoryId).subscribe();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.message || err?.message || 'فشل في إضافة القسم الفرعي');
        },
      }),
    );
  }

  // =========================================================================
  // PUT: /api/MenuSubCategories/{id}
  // =========================================================================
  /** `payload.photoBase64`: undefined = keep the current photo, data URL = replace, null = remove. */
  updateSubCategory(id: number, payload: Partial<CreateSubCategoryDto>): Observable<any> {
    this.isSaving.set(true);
    this.errorMessage.set(null);

    const name = (payload.name || '').trim();
    const body: UpdateMenuSubCategoryRequest = {
      id,
      name,
      name_En: payload.name_En?.trim() || name,
      menuCategoryId: Number(payload.menuCategoryId || 0),
      description: payload.description?.trim() ?? '',
      description_En: payload.description_En?.trim() ?? '',
      catOrder: payload.catOrder ?? 0,
    };
    if (payload.photoBase64 !== undefined) body.photoURL = { base64String: payload.photoBase64 };

    // PUT /MenuSubCategories/{id}?serial={restaurantSerial}
    return this._menus.resolveRestaurantSerial().pipe(
      switchMap((serial) =>
        this.http.put<any>(`${DASHBOARD_API_ENDPOINTS.menuSubCategories}/${id}`, body, {
          params: serial ? { serial } : {},
        }),
      ),

      tap({
        next: () => {
          this.isSaving.set(false);
          this.getAllSubCategories(this.selectedCategoryId()).subscribe();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.message || err?.message || 'فشل في تعديل القسم الفرعي');
        },
      }),
    );
  }

  // =========================================================================
  // DELETE: /api/MenuSubCategories/{id}
  // =========================================================================
  deleteSubCategory(id: number): Observable<any> {
    this.isSaving.set(true);
    this.errorMessage.set(null);

    return this.http.delete<any>(`${DASHBOARD_API_ENDPOINTS.menuSubCategories}/${id}`).pipe(
      tap({
        next: () => {
          this.isSaving.set(false);
          this.getAllSubCategories(this.selectedCategoryId()).subscribe();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.message || err?.message || 'فشل في حذف القسم الفرعي');
        },
      }),
    );
  }
}
