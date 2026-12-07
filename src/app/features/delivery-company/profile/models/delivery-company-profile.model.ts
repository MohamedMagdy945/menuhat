/** Signed-in delivery company — GET /DeliveryCompany/profile → `data`. */
export interface DeliveryCompanyProfile {
  id: number;
  nameAr: string | null;
  nameEn: string | null;
  userName: string | null;
  email: string | null;
  /** Backend path, e.g. `/DeliveryCompanies/delivery_….png` (served under filesUrl). */
  logoUrl: string | null;
  /** Approved by the platform admin. */
  authorize: boolean;
  taxNumber: string | null;
  commercialRegister: string | null;
  baseWebsiteUrl: string | null;
  contactPhone: string | null;
  isActive: boolean;
  /** Always empty here — never displayed. */
  token: string | null;
}
