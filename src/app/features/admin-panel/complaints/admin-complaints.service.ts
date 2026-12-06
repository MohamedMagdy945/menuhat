import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../../core/constants/admin-api.constants';
import { resolveAdminFileUrl } from '../utils/admin-file-url';
import { AdminComplaint } from './models/admin-complaint.model';
import { AdminComplaintStatus } from './models/admin-complaint-status.model';
import { AdminComplaintsQuery } from './models/admin-complaints-query.model';
import { AdminComplaintsResponse } from './models/admin-complaints-response.model';

/** Platform-admin complaints (technical support). Swagger has no response schemas → normalized here. */
@Injectable({
  providedIn: 'root',
})
export class AdminComplaintsService {
  private readonly _http = inject(HttpClient);

  /** GET /Admin/GetComplaintSupport?SortField=id&SortDirection=desc&PageNumber&PageSize&SearchValue&DateFrom&DateTo */
  getComplaints(query: AdminComplaintsQuery): Observable<AdminComplaintsResponse> {
    let params = new HttpParams()
      .set('SortField', 'id')
      .set('SortDirection', 'desc')
      .set('PageNumber', query.pageNumber)
      .set('PageSize', query.pageSize);

    const search = query.searchValue?.trim();
    if (search) params = params.set('SearchValue', search);
    if (query.dateFrom) params = params.set('DateFrom', `${query.dateFrom}T00:00:00`);
    if (query.dateTo) params = params.set('DateTo', `${query.dateTo}T23:59:59`);

    return this._http.get<unknown>(ADMIN_API_ENDPOINTS.complaints, { params }).pipe(
      map((res) => {
        const r = (res ?? {}) as Record<string, unknown>;
        const raw = Array.isArray(res)
          ? res
          : (r['items'] ?? r['listWithDetails'] ?? r['result'] ?? r['data'] ?? []);
        const items = (Array.isArray(raw) ? raw : []).map((c) => normalizeComplaint(c));
        const itemsCount = Number(r['itemsCount']) || items.length;
        return { items, itemsCount, totalPages: Number(r['totalPages']) || 1 };
      }),
    );
  }

  /**
   * GET /SupportComplaints/GetSupportComplaint/{id} — one complaint (used when the details page is
   * opened without the list row in the router state). May be wrapped in `result` / `data`.
   */
  getComplaintById(id: number): Observable<AdminComplaint | null> {
    return this._http.get<unknown>(`${ADMIN_API_ENDPOINTS.complaintById}/${id}`).pipe(
      map((res) => {
        const r = (res ?? {}) as Record<string, unknown>;
        const raw = r['result'] ?? r['data'] ?? res;
        const item = Array.isArray(raw) ? raw[0] : raw;
        const complaint = item ? normalizeComplaint(item) : null;
        return complaint?.id ? complaint : null;
      }),
    );
  }

  /** GET /Admin/GetSupportComplaintImages?ComplaintId= → resolved image URLs. */
  getComplaintImages(complaintId: number): Observable<string[]> {
    const params = new HttpParams().set('ComplaintId', complaintId);
    return this._http.get<unknown>(ADMIN_API_ENDPOINTS.complaintImages, { params }).pipe(
      map((res) => {
        const r = (res ?? {}) as Record<string, unknown>;
        const raw = Array.isArray(res) ? res : (r['items'] ?? r['result'] ?? r['data'] ?? []);
        return (Array.isArray(raw) ? raw : [])
          .map((img) => resolveAdminFileUrl(imagePath(img)))
          .filter(Boolean);
      }),
    );
  }

  /** GET /CommonData/FillComplaintStatusesDropdown */
  getStatuses(): Observable<AdminComplaintStatus[]> {
    return this._http
      .get<AdminComplaintStatus[]>(ADMIN_API_ENDPOINTS.complaintStatuses)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }
}

/** Maps the alternative field names the backend may use onto AdminComplaint. */
function normalizeComplaint(raw: unknown): AdminComplaint {
  const c = (raw ?? {}) as Record<string, unknown>;
  const pick = <T>(...keys: string[]): T | null => {
    for (const k of keys) if (c[k] !== undefined && c[k] !== null && c[k] !== '') return c[k] as T;
    return null;
  };
  return {
    id: Number(pick('id', 'complaintId')) || 0,
    serial: pick('serial', 'complaintSerial', 'code'),
    title: pick('title'),
    discription: pick('discription', 'description'),
    phone: pick('phone', 'mobile'),
    email: pick('email'),
    menuId: pick('menuId'),
    clientName: pick('clientName', 'menuName'),
    userId: pick('userId'),
    fullName: pick('fullName', 'userName', 'username'),
    complaintStatusId: pick('complaintStatusId', 'statusId'),
    complaintStatusName: pick(
      'complaintStatusName',
      'complaintStatusName_Ar',
      'statusName',
      'status',
    ),
    insertDate: pick('insertDate', 'createdDate', 'date', 'complaintDate'),
  };
}

/** An image item may be a plain path or an object with a path field. */
function imagePath(img: unknown): string {
  if (typeof img === 'string') return img;
  const o = (img ?? {}) as Record<string, unknown>;
  const path =
    o['imageURL'] ?? o['imageUrl'] ?? o['photoURL'] ?? o['imagePath'] ?? o['path'] ?? o['url'];
  return typeof path === 'string' ? path : '';
}
