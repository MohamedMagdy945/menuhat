/** `data` of GET /ClientsMenus/{id} — the fields the owner's edit page uses. */
export interface OwnerRestaurant {
  id: number;
  serial: string;
  clientName: string;
  clientName_En: string | null;
  governmentId: number;
  cityId: number;
  address: string | null;
  address_En: string | null;
  fieldId: number;
  orderConditionId: number;
  latitude: number | null;
  longitude: number | null;
  pdfURL: string | null;
  logoURL: string | null;
  coverURL: string | null;
  /** "HH:mm:ss" */
  fromTime: string | null;
  /** "HH:mm:ss" */
  toTime: string | null;
  notes: string | null;
  isVisable: boolean;
  /** 1 restaurant delivery, 2 delivery company, 3 both. */
  delivryMethod: number;
  deliveryCompanies: { deliveryCompanyId: number }[] | null;
}
