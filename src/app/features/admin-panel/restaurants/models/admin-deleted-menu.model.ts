/** Item of GET /Admin/GetDeletedMenus (`items[]`). */
export interface AdminDeletedMenu {
  id: number;
  no: number;
  userId: number;
  clientName: string;
  clientName_En: string | null;
  governmentId: number;
  cityId: number;
  fieldId: number;
  address: string | null;
  address_En: string | null;
  orderConditionId: number | null;
  createdDate: string;
  expireDate: string | null;
  serial: string;
  notes: string | null;
  logoURL: string | null;
  coverURL: string | null;
  pdfURL: string | null;
  qrCodePath: string | null;
  hasNoImage: boolean | null;
  latitude: number | null;
  longitude: number | null;
  visitsCount: number;
  isSponser: boolean | null;
  isVisable: boolean | null;
  isOpen: boolean | null;
  statusOpen?: number | null;
  fromTime: string | null;
  toTime: string | null;
  isDeleted: boolean;
  isSentNotify: boolean | null;
  isDeliveryResponsibiltyMenu: boolean | null;
  delivryMethod: number | null;
}
