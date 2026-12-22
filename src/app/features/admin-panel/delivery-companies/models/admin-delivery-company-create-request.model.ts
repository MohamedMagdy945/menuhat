import { AdminUserPhotoPayload } from '../../users/models/admin-user-photo-payload.model';

/** Request body for POST /Admin/AddDeliveryCompany (AddDeliveryCompanyDTO). */
export interface AdminDeliveryCompanyCreateRequest {
  nameAr: string;
  nameEn: string;
  userName: string;
  email: string;
  password: string;
  logo?: AdminUserPhotoPayload | null;
  taxNumber?: string | null;
  commercialRegister?: string | null;
  baseWebsiteUrl?: string | null;
  contactPhone: string;
  adminPhone?: string | null;
  isActive: boolean;
  integrationType: number;
}
