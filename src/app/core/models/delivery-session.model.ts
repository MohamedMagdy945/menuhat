/**
 * Signed-in delivery company or delivery driver (stored by UserDataService as `deliveryData`).
 * Built from the DeliveryCompany/login response; the token itself is kept in `usertoken`.
 */
export interface DeliverySession {
  kind: 'company' | 'driver';
  /** Company id (company) or driver id (driver). */
  id: number;
  deliveryCompanyId: number;
  nameAr: string | null;
  nameEn: string | null;
  email: string | null;
  phone: string | null;
  /** Backend path of the company logo (company only). */
  logoUrl: string | null;
}
