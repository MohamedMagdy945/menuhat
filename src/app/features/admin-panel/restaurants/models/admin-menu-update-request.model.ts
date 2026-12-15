/** Body of PUT /Admin/PutMenu/{id} (Swagger: ClientsMenusDTO). Times are "HH:mm:ss". */
export interface AdminMenuUpdateRequest {
  id: number;
  clientName: string | null;
  clientName_En: string | null;
  governmentId: number;
  cityId: number;
  address: string | null;
  address_En: string | null;
  fieldId: number;
  orderConditionId: number;
  notes: string;
  hasNoImage: boolean | null;
  latitude: number | null;
  longitude: number | null;
  fromTime: string;
  toTime: string;
  isVisable: boolean | null;
  /** Required: 1 own delivery, 2 delivery company, 3 both. */
  deliverymthod: number;
  deliveryCompanyIds: number[];
}
