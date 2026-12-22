import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../../core/constants/admin-api.constants';
import { AdminMenu } from '../restaurants/models/admin-menu.model';
import { AdminMenusResponse } from '../restaurants/models/admin-menus-response.model';
import { AdminAddUserRequest } from './models/admin-add-user-request.model';
import { AdminUpdateUserRequest } from './models/admin-update-user-request.model';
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

  /** GET /Admin/GetUserById/{id} — accepts the user directly or wrapped in `result` / `data`. */
  getUserById(id: number): Observable<AdminUser | null> {
    return this._http
      .get<AdminUser | { result?: AdminUser; data?: AdminUser } | null>(
        `${ADMIN_API_ENDPOINTS.userById}/${id}`,
      )
      .pipe(
        map((res) => {
          if (!res) return null;
          const wrapped = res as { result?: AdminUser; data?: AdminUser };
          const user = wrapped.result ?? wrapped.data ?? (res as AdminUser);
          return user && typeof user === 'object' && 'id' in user ? user : null;
        }),
      );
  }

  /** GET /Admin/GetAllMenu?SortField=id&UserId — restaurants owned by the user (first 50). */
  getMenusOfUser(userId: number): Observable<AdminMenu[]> {
    const params = new HttpParams()
      .set('SortField', 'id')
      .set('PageNumber', 1)
      .set('PageSize', 50)
      .set('UserId', userId);
    return this._http.get<AdminMenusResponse>(ADMIN_API_ENDPOINTS.allMenus, { params }).pipe(
      map((res) =>
        (Array.isArray(res?.items) ? res.items : []).filter(
          // Guard against the filter being ignored: keep only this user's restaurants.
          (m) => m.userId == null || Number(m.userId) === userId,
        ),
      ),
    );
  }

  /** POST /Admin/AddUser */
  addUser(payload: AdminAddUserRequest): Observable<unknown> {
    return this._http.post(ADMIN_API_ENDPOINTS.addUser, payload);
  }

  /** PUT /Admin/UpdateUser/{id}?addressId= */
  updateUser(
    id: number,
    payload: AdminUpdateUserRequest,
    addressId?: number | null,
  ): Observable<unknown> {
    let params = new HttpParams();
    if (addressId != null && Number.isInteger(addressId) && addressId > 0) {
      params = params.set('addressId', addressId);
    }
    return this._http.put(`${ADMIN_API_ENDPOINTS.updateUser}/${id}`, payload, { params });
  }

  /** DELETE /Admin/DeleteUser/{id} */
  deleteUser(id: number): Observable<unknown> {
    return this._http.delete(`${ADMIN_API_ENDPOINTS.deleteUser}/${id}`);
  }
}
