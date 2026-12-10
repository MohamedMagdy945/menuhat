import { AdminPermissionAction } from './admin-permission-action.model';

/** A column of the permissions matrix. */
export interface AdminPermissionColumn {
  key: AdminPermissionAction;
  label: string;
}
