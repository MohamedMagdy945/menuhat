import { AdminUser } from './admin-user.model';

/** GET /Admin/GetUsers, normalized. */
export interface AdminUsersResponse {
  items: AdminUser[];
  itemsCount: number;
  totalPages: number;
}
