/** Body of POST /DeliveryCompany/Register (Swagger: DeliveryCompanyDto). Required: nameAr, email, userName, password. */
export interface DeliveryCompanyRegisterRequest {
  nameAr: string;
  nameEn: string | null;
  /** Full data URL (`data:image/...;base64,...`) or null. */
  logoBase64: string | null;
  taxNumber: string | null;
  commercialRegister: string | null;
  baseWebsiteUrl: string | null;
  email: string;
  userName: string;
  password: string;
}
