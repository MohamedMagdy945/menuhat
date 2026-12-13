/** A chosen addition on a cart line (`products[].additions[]` of GET /CartMenus/GetCartsByUserId). */
export interface CartLineAddition {
  additionId: number;
  additionName: string;
  quantity: number;
  price: number;
  total: number;
}
