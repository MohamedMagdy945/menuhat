/** Item of GET /Admin/GetAllMenu (one restaurant menu). */
export interface AdminMenu {
  menuId: number;
  userId: number;
  no: number;
  serial: string;
  notes: string | null;
  clientName: string;
  clientName_En: string | null;
  governmentId: number;
  cityId: number;
  address: string | null;
  address_En: string | null;
  fieldId: number;
  createdDate: string;
  hasNoImage: boolean | null;
  logoURL: string | null;
  pdfURL: string | null;
  fromTime: string | null;
  toTime: string | null;
  isVisable: boolean | null;
  isOpen: boolean | null;
  statusOpen?: number | null;
  qrCodePath: string | null;
  visitsCount: number;
  /** Average rating, when the backend sends it. */
  rate?: number | null;
  /** Number of ratings, when the backend sends it. */
  ratesCount?: number | null;
}
