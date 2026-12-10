/** One add-on of an order line (`details[].additions[]` of GET /MenusOrders/GetOrderAndDetails/{id}). */
export interface OrderItemAddition {
  id: number | string;
  name: string;
  nameEn?: string;
  quantity: number;
  price: number;
}
