import { AdminDeliveryRequest } from './admin-delivery-request.model';

/** Response envelope of GET /Admin/GetDeliveryRequests. */
export interface AdminDeliveryRequestsResponse {
  message?: string;
  data?: AdminDeliveryRequest[] | null;
}
