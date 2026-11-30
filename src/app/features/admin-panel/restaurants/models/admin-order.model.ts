/** One order from GET /Admin/GetAllOrders (`items`). */
export interface AdminOrder {
  id: number;
  rowNo: number | null;
  userId: number | null;
  /** 1 delivery, 2 in car, 3 takeaway, 4 dine in. */
  orderTypeId: number | null;
  fullName: string | null;
  email: string | null;
  menuId: number;
  clientName: string | null;
  serial: string | null;
  orderTotal: number | null;
  orderDate: string | null;
  mobile: string | null;
  mobile2: string | null;
  government_Ar: string | null;
  city_Ar: string | null;
  address: string | null;
  isRecieved: boolean | null;
  isCompleted: boolean | null;
  refuseReason: string | null;
  /** 1 pending, 2 preparing, 3 prepared, 4 completed, 5 rejected. */
  orderStatusId: number | null;
  orderStatusName_Ar: string | null;
  serialOrder: string | null;
  isCancel: boolean | null;
  currentStatusTime: string | null;
  carColor: string | null;
  carType: string | null;
  carNo: string | null;
  tableNumber: string | null;
  hallNumber: string | null;
  notes: string | null;
}
