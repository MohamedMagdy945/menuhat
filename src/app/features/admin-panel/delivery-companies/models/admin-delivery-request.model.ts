/** One pending request from GET /Admin/GetDeliveryRequests (`data`). */
export interface AdminDeliveryRequest {
  id: number;
  nameAr: string | null;
  nameEn: string | null;
  userName: string | null;
  email: string | null;
  taxNumber: string | null;
  commercialRegister: string | null;
  baseWebsiteUrl: string | null;
  contactPhone: string | null;
  createdAt: string | null;
}
