/**
 * Body of PUT /DeliveryCompany/profile (Swagger: UpdateDeliveryCompanyProfileDto; every field
 * nullable). `adminPhone` and `logoBase64` are left out unless changed, so the current values
 * are not overwritten.
 */
export interface UpdateDeliveryCompanyProfileRequest {
  nameAr: string | null;
  nameEn: string | null;
  userName: string | null;
  email: string | null;
  contactPhone: string | null;
  adminPhone?: string | null;
  taxNumber: string | null;
  commercialRegister: string | null;
  baseWebsiteUrl: string | null;
  /** Data URL of a new logo. */
  logoBase64?: string | null;
}
