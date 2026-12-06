/** `data` of POST /DeliveryCompany/login?IsDelivery=true (role DeliveryDriver). */
export interface DeliveryDriverAccount {
  driverId: number;
  deliveryCompanyId: number;
  nameAr: string | null;
  nameEn: string | null;
  isActive: boolean | null;
  phone: string | null;
  token: string;
}
