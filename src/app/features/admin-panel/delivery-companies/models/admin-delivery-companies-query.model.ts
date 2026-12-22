/** Query parameters for GET /Admin/GetAllDeliveryCompanies. */
export interface AdminDeliveryCompaniesQuery {
  pageNumber: number;
  pageSize: number;
  searchValue?: string;
  sortField?: string;
  sortDirection?: 'asc' | 'desc';
  isActive?: boolean | null;
  integrationType?: number | null;
}
