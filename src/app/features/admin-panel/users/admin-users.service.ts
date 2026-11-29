import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../../core/constants/admin-api.constants';
import { AdminUser } from './models/admin-user.model';
import { AdminUsersQuery } from './models/admin-users-query.model';
import { AdminUsersResponse } from './models/admin-users-response.model';

/** Platform-admin users (Admin/*User endpoints). */
@Injectable({
  providedIn: 'root',
})
export class AdminUsersService {
  private readonly _http = inject(HttpClient);

  /** GET /Admin/GetUsers?SortField=id&PageNumber&PageSize&SearchValue&UserTypeId */
  getUsers(query: AdminUsersQuery): Observable<AdminUsersResponse> {
    let params = new HttpParams()
      .set('SortField', 'id')
      .set('PageNumber', query.pageNumber)
      .set('PageSize', query.pageSize);

    const search = query.searchValue?.trim();
    if (search) params = params.set('SearchValue', search);
    if (query.userTypeId) params = params.set('UserTypeId', query.userTypeId);

    return this._http
      .get<{
        items?: AdminUser[];
        itemsCount?: number;
        totalPages?: number;
      }>(ADMIN_API_ENDPOINTS.allUsers, { params })
      .pipe(
        map((res) => ({
          items: Array.isArray(res?.items) ? res.items : [],
          itemsCount: res?.itemsCount ?? 0,
          totalPages: res?.totalPages ?? 1,
        })),
      );
  }

  /** DELETE /Admin/DeleteUser/{id} */
  deleteUser(id: number): Observable<unknown> {
    return this._http.delete(`${ADMIN_API_ENDPOINTS.deleteUser}/${id}`);
  }
}
