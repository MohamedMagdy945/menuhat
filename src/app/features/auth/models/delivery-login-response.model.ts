/** POST /DeliveryCompany/login response: `{ message, data }` (data = company or driver account). */
export interface DeliveryLoginResponse<T> {
  message: string | null;
  data: T | null;
}
