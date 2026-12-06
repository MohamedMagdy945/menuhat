import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../../core/constants/admin-api.constants';
import { resolveAdminFileUrl } from '../utils/admin-file-url';
import { AdminSystemImage } from './models/admin-system-image.model';
import { AdminSystemImageRequest } from './models/admin-system-image-request.model';

/** System image library (Admin/*SystemImage*, AddCategoriesKeywords, ImportCategoriesImages). */
@Injectable({
  providedIn: 'root',
})
export class AdminSystemImagesService {
  private readonly _http = inject(HttpClient);

  /** GET /Admin/GetAllSystemImage?searchModel= — no paging on the server. */
  getAll(search = ''): Observable<AdminSystemImage[]> {
    let params = new HttpParams();
    if (search.trim()) params = params.set('searchModel', search.trim());
    return this._http.get<unknown>(ADMIN_API_ENDPOINTS.systemImages, { params }).pipe(
      map((res) => {
        const r = (res ?? {}) as Record<string, unknown>;
        const raw = Array.isArray(res)
          ? res
          : (r['items'] ?? r['result'] ?? r['data'] ?? r['listWithDetails'] ?? []);
        return (Array.isArray(raw) ? raw : []).map((item, i) => normalizeSystemImage(item, i));
      }),
    );
  }

  /** POST /Admin/AddCategoriesKeywords */
  add(body: AdminSystemImageRequest): Observable<unknown> {
    return this._http.post(ADMIN_API_ENDPOINTS.addSystemImage, body);
  }

  /** POST /Admin/ImportCategoriesImages — multipart/form-data, field `file` (Excel sheet). */
  importExcel(file: File): Observable<unknown> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this._http.post(ADMIN_API_ENDPOINTS.importSystemImages, form);
  }
}

function normalizeSystemImage(raw: unknown, index: number): AdminSystemImage {
  const c = (raw ?? {}) as Record<string, unknown>;
  const text = (...keys: string[]): string | null => {
    for (const k of keys) {
      const v = c[k];
      if (typeof v === 'string' && v.trim()) return v.trim();
    }
    return null;
  };
  const photo = c['photoURL'] ?? c['photoUrl'] ?? c['imageURL'] ?? c['imagePath'] ?? c['path'];
  const photoPath =
    typeof photo === 'string'
      ? photo
      : typeof (photo as { base64String?: unknown } | null)?.base64String === 'string'
        ? String((photo as { base64String: string }).base64String)
        : '';
  return {
    id: Number(c['id'] ?? c['systemImageId']) || index + 1,
    itemName_ar: text('itemName_ar', 'itemName_Ar', 'nameAr', 'name'),
    itemName_en: text('itemName_en', 'itemName_En', 'nameEn'),
    itemCategory_ar: text('itemCategory_ar', 'itemCategory_Ar', 'categoryAr', 'category'),
    itemCategory_en: text('itemCategory_en', 'itemCategory_En', 'categoryEn'),
    keywords_ar: text('keywords_ar', 'keyWords_ar', 'keywords_Ar', 'keywords'),
    keyWords_en: text('keyWords_en', 'keywords_en', 'keyWords_En'),
    photoUrl: photoPath.startsWith('data:') ? photoPath : resolveAdminFileUrl(photoPath),
  };
}
