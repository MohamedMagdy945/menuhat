import { AdminUserPhotoPayload } from '../../users/models/admin-user-photo-payload.model';

/** Request body for PUT /Admin/UpdateDeliveryCompany/{id} (UpdateDeliveryCompanyDTO). */
export interface AdminDeliveryCompanyUpdateRequest {
  nameAr: string;
  nameEn: string;
  userName: string;
  email: string;
  newPassword?: string | null;
  logo?: AdminUserPhotoPayload | null;
  taxNumber?: string | null;
  commercialRegister?: string | null;
  baseWebsiteUrl?: string | null;
  contactPhone: string;
  adminPhone?: string | null;
  isActive: boolean;
  integrationType: number;
}
