import { AdminDeliveryCompany } from './admin-delivery-company.model';

/** Response of GET /Admin/GetAllDeliveryCompanies. */
export interface AdminDeliveryCompaniesResponse {
  items: AdminDeliveryCompany[];
  itemsCount: number;
  totalPages: number;
}
