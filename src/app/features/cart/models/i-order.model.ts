import { MenuOrderDetail } from './menu-order-detail.model';

export interface IOrder {
  menuOrdersId: number;
  clientName: string;
  clientName_En: string | null;
  serial: string;
  logoURL: string | null;
  fullName: string;
  serialOrder: string;
  orderTotal: number;
  orderDate: string;
  isRecieved: boolean | null;
  menuSerial: string;
  isCompleted: boolean | null;
  refuseReason: string | null;
  orderStatusId: number;
  orderStatusName_Ar: string;
  orderStatusName_En: string;
  isDelivery: boolean | null;
  rate: number;
  deliveryService: number | null;
  orderTypeId: number;
  items: any[];
  notes: string | null;
  details: MenuOrderDetail[];
}
