import { AdminComplaint } from './admin-complaint.model';

/** GET /Admin/GetComplaintSupport, normalized. */
export interface AdminComplaintsResponse {
  items: AdminComplaint[];
  itemsCount: number;
  totalPages: number;
}
