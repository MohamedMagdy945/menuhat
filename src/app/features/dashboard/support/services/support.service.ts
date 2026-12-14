import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { DASHBOARD_API_ENDPOINTS } from '../../../../core/constants/dashboard-api.constants';
import { ComplaintItem } from '../models/complaint-item.model';
import { resolveImageUrl } from '../../../../shared/utils/resolve-image-url';
import { SendComplaintPayload } from '../models/send-complaint-payload.model';

@Injectable({
  providedIn: 'root',
})
export class SupportService {
  private readonly http = inject(HttpClient);

  /**
   * GET /SupportComplaints?SortField=id&SortDirection=desc — the owner's complaints, newest first.
   * Swagger has no response schema, so the list and field names are normalized here.
   */
  getComplaints(): Observable<ComplaintItem[]> {
    const params = new HttpParams().set('SortField', 'id').set('SortDirection', 'desc');
    return this.http.get<unknown>(DASHBOARD_API_ENDPOINTS.complaints, { params }).pipe(
      map((res) => {
        const r = (res ?? {}) as Record<string, unknown>;
        const raw = Array.isArray(res)
          ? res
          : (r['items'] ?? r['listWithDetails'] ?? r['result'] ?? r['data'] ?? []);
        return (Array.isArray(raw) ? raw : []).map((item) => toComplaintItem(item));
      }),
    );
  }

  /**
   * GET /SupportComplaints/GetSupportComplaint/{id} — one complaint with its `images`
   * (plain object; a `result` / `data` wrapper is accepted too).
   */
  getComplaintDetails(id: number | string): Observable<ComplaintItem | null> {
    return this.http
      .get<unknown>(`${DASHBOARD_API_ENDPOINTS.complaintDetails}/${encodeURIComponent(String(id))}`)
      .pipe(
        map((res) => {
          const r = (res ?? {}) as Record<string, unknown>;
          const raw = r['result'] ?? r['data'] ?? res;
          const item = Array.isArray(raw) ? raw[0] : raw;
          return item ? toComplaintItem(item) : null;
        }),
      );
  }

  /**
   * Submits a new complaint
   */
  sendComplaints(payload: SendComplaintPayload): Observable<any> {
    return this.http.post<any>(DASHBOARD_API_ENDPOINTS.complaints, payload);
  }
}

/** Status names by id (GET /CommonData/FillComplaintStatusesDropdown). */
const STATUS_NAMES: Record<number, string> = {
  1: 'مستلم',
  2: 'قيد المعالجة',
  3: 'تم الحل',
  4: 'مغلقة',
  5: 'رفض',
};

/** Maps the alternative field names the backend may use onto ComplaintItem. */
function toComplaintItem(raw: unknown): ComplaintItem {
  const c = (raw ?? {}) as Record<string, unknown>;
  const pick = <T>(...keys: string[]): T | null => {
    for (const k of keys) if (c[k] !== undefined && c[k] !== null && c[k] !== '') return c[k] as T;
    return null;
  };
  const id = pick<number | string>('id', 'complaintId') ?? '';
  const statusId = Number(pick('complaintStatusId', 'statusId')) || null;
  const statusName = pick<string>(
    'complaintStatusName',
    'complaintStatusName_Ar',
    'statusName',
    'status',
  );
  return {
    id,
    code: String(pick('serial', 'complaintSerial', 'code') ?? (id !== '' ? `#${id}` : '')),
    title: pick<string>('title') ?? '',
    phone: pick<string>('phone', 'mobile') ?? '',
    date: formatDate(pick<string>('insertDate', 'createdDate', 'date', 'complaintDate')),
    status: statusName ?? (statusId ? STATUS_NAMES[statusId] : null) ?? 'مستلم',
    statusId,
    discription: pick<string>('discription', 'description') ?? '',
    email: pick<string>('email') ?? '',
    menuId: Number(pick('menuId')) || undefined,
    images: (Array.isArray(c['images']) ? (c['images'] as unknown[]) : [])
      .map((img) => resolveImageUrl(imagePath(img)))
      .filter(Boolean),
    lastModified: formatDate(pick<string>('lastModifiedDate', 'modifiedDate')),
  };
}

/** An image item may be a plain path or an object with a path / base64 field. */
function imagePath(img: unknown): string {
  if (typeof img === 'string') return img;
  const o = (img ?? {}) as Record<string, unknown>;
  const path =
    o['imageURL'] ??
    o['imageUrl'] ??
    o['photoURL'] ??
    o['imagePath'] ??
    o['path'] ??
    o['url'] ??
    o['base64String'];
  return typeof path === 'string' ? path : '';
}

function formatDate(value: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}
