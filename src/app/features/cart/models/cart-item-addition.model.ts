/** One chosen addition of a cart line, as sent to POST /CartMenus/AddItemsToCart. */
export interface CartItemAddition {
  additionId: number;
  quantity: number;
}
