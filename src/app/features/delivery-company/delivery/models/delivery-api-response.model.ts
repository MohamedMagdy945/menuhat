/** Envelope of the DeliveryCompany/drivers endpoints: `{ message, data }`. */
export interface DeliveryApiResponse<T> {
  message: string;
  data: T;
}
