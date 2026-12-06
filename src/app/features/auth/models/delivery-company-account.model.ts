/** `data` of POST /DeliveryCompany/login?IsDelivery=false (role DeliveryCompany). */
export interface DeliveryCompanyAccount {
  id: number;
  nameAr: string | null;
  nameEn: string | null;
  userName: string | null;
  email: string | null;
  logoUrl: string | null;
  authorize: boolean | null;
  taxNumber: string | null;
  commercialRegister: string | null;
  baseWebsiteUrl: string | null;
  contactPhone: string | null;
  isActive: boolean | null;
  token: string;
}
