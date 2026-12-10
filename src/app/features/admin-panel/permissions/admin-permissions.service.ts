import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../../core/constants/admin-api.constants';
import { AdminMenuPermission } from './models/admin-menu-permission.model';
import { AdminPermission } from './models/admin-permission.model';
import { AdminUserPermissions } from './models/admin-user-permissions.model';

type RawMenuPermission = Partial<Record<keyof AdminMenuPermission, unknown>>;

/** Admin users' permissions (UsersPermissions/*) — super admin only. */
@Injectable({
  providedIn: 'root',
})
export class AdminPermissionsService {
  private readonly _http = inject(HttpClient);

  /** GET /UsersPermissions/GetAllPermission */
  getAllPermissions(): Observable<AdminPermission[]> {
    return this._http
      .get<AdminPermission[] | null>(ADMIN_API_ENDPOINTS.allPermissions)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  /** GET /UsersPermissions?UserId — every saved permission of the user (any system). */
  getUserPermissions(userId: number): Observable<AdminMenuPermission[]> {
    const params = new HttpParams().set('UserId', userId);
    return this._http
      .get<{ perms?: RawMenuPermission[] | null } | null>(ADMIN_API_ENDPOINTS.userPermissions, {
        params,
      })
      .pipe(
        map((res) =>
          (Array.isArray(res?.perms) ? res.perms : []).map((p) => ({
            menuId: Number(p.menuId),
            caption: String(p.caption ?? ''),
            open: p.open === true,
            read: p.read === true,
            insert: p.insert === true,
            update: p.update === true,
            delete: p.delete === true,
            print: p.print === true,
          })),
        ),
      );
  }

  /** POST /UsersPermissions/SetUserPermissionsMenuhat */
  saveUserPermissions(body: AdminUserPermissions): Observable<unknown> {
    return this._http.post(ADMIN_API_ENDPOINTS.setUserPermissions, body);
  }
}
