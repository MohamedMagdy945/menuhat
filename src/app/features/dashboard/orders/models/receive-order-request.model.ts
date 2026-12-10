/**
 * Query of POST /MenusOrders/Receive/{id}: the restaurant's own delivery cost, or the delivery
 * company that takes the order — exactly one of them for a delivery order, none otherwise.
 */
export interface ReceiveOrderRequest {
  deliveryService?: number;
  deliveryCompanyId?: number;
}
