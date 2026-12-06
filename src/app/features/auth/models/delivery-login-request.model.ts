/** POST /DeliveryCompany/login body (company and driver). */
export interface DeliveryLoginRequest {
  emailOrPhone: string;
  password: string;
}
