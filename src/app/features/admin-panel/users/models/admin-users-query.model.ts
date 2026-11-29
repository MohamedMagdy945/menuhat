/** Query params of GET /Admin/GetUsers. */
export interface AdminUsersQuery {
  pageNumber: number;
  pageSize: number;
  searchValue?: string;
  userTypeId?: number | null;
}
