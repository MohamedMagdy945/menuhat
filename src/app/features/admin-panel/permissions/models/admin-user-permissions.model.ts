import { AdminMenuPermission } from './admin-menu-permission.model';

/** GET /UsersPermissions?UserId and POST SetUserPermissionsMenuhat body (UserPermsDTO). */
export interface AdminUserPermissions {
  userId: number;
  perms: AdminMenuPermission[];
}
