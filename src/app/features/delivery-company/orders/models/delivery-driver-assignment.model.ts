/** Emitted by an order card after PUT /DeliveryCompany/orders/{orderId}/assign-driver/{driverId}. */
export interface DeliveryDriverAssignment {
  orderId: number;
  driverId: number;
  driverName: string;
  deliveryService: number;
}
