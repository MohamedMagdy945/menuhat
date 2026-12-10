/** One order of GET /DeliveryCompany/orders (company) or GET /DeliveryCompany/driver/my-orders (driver). */
export interface DeliveryCompanyOrder {
  id: number;
  serial: string;
  orderDate: string;
  orderTotal: number;
  /** Delivery fee (null until set). */
  deliveryService: number | null;
  isDelivery: boolean | null;
  /** Assigned driver id (backend spelling). */
  deliveymenofDeliveryCompany: number | null;
  /** Assigned driver name. */
  nameAr: string | null;
  menuId: number;
  clientName: string | null;
  clientNameEn: string | null;
  clientMenuAddress: string | null;
  clientMenuAddressEn: string | null;
  clientMenuLatitude: number | null;
  clientMenuLongitude: number | null;
  userId: number;
  userFullName: string | null;
  mobile: string | null;
  mobile2: string | null;
  addressId: number | null;
  userAddress: string | null;
  latitude: number | null;
  longitude: number | null;
}
