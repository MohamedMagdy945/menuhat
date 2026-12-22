import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../../core/constants/admin-api.constants';
import { AdminDeliveryCompaniesQuery } from './models/admin-delivery-companies-query.model';
import { AdminDeliveryCompaniesResponse } from './models/admin-delivery-companies-response.model';
import { AdminDeliveryCompany } from './models/admin-delivery-company.model';
import { AdminDeliveryCompanyCreateRequest } from './models/admin-delivery-company-create-request.model';
import { AdminDeliveryCompanyUpdateRequest } from './models/admin-delivery-company-update-request.model';
import { AdminDeliveryRequest } from './models/admin-delivery-request.model';
import { AdminDeliveryRequestsResponse } from './models/admin-delivery-requests-response.model';

/** Platform-admin delivery companies & registration requests (Admin/*Delivery* endpoints). */
@Injectable({
  providedIn: 'root',
})
export class AdminDeliveryCompaniesService {
  private readonly _http = inject(HttpClient);

  /** GET /Admin/GetAllDeliveryCompanies */
  getAll(query: AdminDeliveryCompaniesQuery): Observable<AdminDeliveryCompaniesResponse> {
    let params = new HttpParams()
      .set('SortField', query.sortField ?? 'id')
      .set('SortDirection', query.sortDirection ?? 'desc')
      .set('PageNumber', query.pageNumber)
      .set('PageSize', query.pageSize);

    const search = query.searchValue?.trim();
    if (search) params = params.set('SearchValue', search);
    if (query.isActive !== null && query.isActive !== undefined) {
      params = params.set('IsActive', query.isActive);
    }
    if (query.integrationType !== null && query.integrationType !== undefined) {
      params = params.set('IntegrationType', query.integrationType);
    }

    return this._http
      .get<Partial<AdminDeliveryCompaniesResponse> | null>(
        ADMIN_API_ENDPOINTS.allDeliveryCompanies,
        { params },
      )
      .pipe(
        map((res) => ({
          items: Array.isArray(res?.items) ? res.items : [],
          itemsCount: res?.itemsCount ?? 0,
          totalPages: Math.max(res?.totalPages ?? 1, 1),
        })),
      );
  }

  /** GET /Admin/GetDeliveryCompanyById/{id} → AdminDeliveryCompany */
  getById(id: number): Observable<AdminDeliveryCompany | null> {
    return this._http
      .get<
        AdminDeliveryCompany | { result?: AdminDeliveryCompany; data?: AdminDeliveryCompany } | null
      >(`${ADMIN_API_ENDPOINTS.deliveryCompanyById}/${id}`)
      .pipe(
        map((res) => {
          if (!res) return null;
          const wrapped = res as { result?: AdminDeliveryCompany; data?: AdminDeliveryCompany };
          const company = wrapped.result ?? wrapped.data ?? (res as AdminDeliveryCompany);
          return company && typeof company === 'object' && 'id' in company ? company : null;
        }),
      );
  }

  /** POST /Admin/AddDeliveryCompany */
  add(payload: AdminDeliveryCompanyCreateRequest): Observable<unknown> {
    return this._http.post(ADMIN_API_ENDPOINTS.addDeliveryCompany, payload);
  }

  /** PUT /Admin/UpdateDeliveryCompany/{id} */
  update(id: number, payload: AdminDeliveryCompanyUpdateRequest): Observable<unknown> {
    return this._http.put(`${ADMIN_API_ENDPOINTS.updateDeliveryCompany}/${id}`, payload);
  }

  /** PUT /Admin/ToggleDeliveryCompanyActive/{id} */
  toggleActive(id: number): Observable<unknown> {
    return this._http.put(`${ADMIN_API_ENDPOINTS.toggleDeliveryCompanyActive}/${id}`, null);
  }

  /** DELETE /Admin/DeleteDeliveryCompany/{id} */
  delete(id: number): Observable<unknown> {
    return this._http.delete(`${ADMIN_API_ENDPOINTS.deleteDeliveryCompany}/${id}`);
  }

  /** PUT /Admin/RestoreDeliveryCompany/{id} */
  restore(id: number): Observable<unknown> {
    return this._http.put(`${ADMIN_API_ENDPOINTS.restoreDeliveryCompany}/${id}`, null);
  }

  /** GET /Admin/GetDeliveryRequests?status= */
  getRequests(status?: number | null): Observable<AdminDeliveryRequest[]> {
    let params = new HttpParams();
    if (status !== null && status !== undefined) params = params.set('status', status);

    return this._http
      .get<AdminDeliveryRequestsResponse | AdminDeliveryRequest[] | null>(
        ADMIN_API_ENDPOINTS.deliveryRequests,
        { params },
      )
      .pipe(
        map((res) => {
          if (Array.isArray(res)) return res;
          return Array.isArray(res?.data) ? res.data : [];
        }),
      );
  }

  /** PUT /Admin/ReviewDeliveryRequest ← raw JSON integer company id */
  reviewRequest(id: number): Observable<unknown> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this._http.put(ADMIN_API_ENDPOINTS.reviewDeliveryRequest, JSON.stringify(id), {
      headers,
    });
  }
}
