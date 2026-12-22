/** One delivery company from GET /Admin/GetAllDeliveryCompanies (`items`). */
export interface AdminDeliveryCompany {
  id: number;
  nameAr: string | null;
  nameEn: string | null;
  userName: string | null;
  email: string | null;
  logoUrl: string | null;
  taxNumber: string | null;
  commercialRegister: string | null;
  baseWebsiteUrl: string | null;
  contactPhone: string | null;
  adminPhone: string | null;
  isActive: boolean;
  integrationType: number;
  createdAt: string | null;
}
