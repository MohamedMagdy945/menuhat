import { AdminDeletedMenu } from './admin-deleted-menu.model';

/** Response of GET /Admin/GetDeletedMenus. */
export interface AdminDeletedMenusResponse {
  items: AdminDeletedMenu[];
  totalCount: number;
  pageSize: number;
  pageNumber: number;
  totalPages: number;
}
