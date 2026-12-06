/** Query params of GET /Admin/GetComplaintSupport. */
export interface AdminComplaintsQuery {
  pageNumber: number;
  pageSize: number;
  searchValue?: string;
  /** yyyy-MM-dd ('' = open). */
  dateFrom?: string;
  dateTo?: string;
}
