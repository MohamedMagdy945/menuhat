import { Base64FilePayload } from '../../../restaurants/models/base64-file-payload.model';

/**
 * Body of PUT /ClientsMenus/{id} (ClientsMenusDTO). Files are sent only when replaced
 * (`null` keeps the current one). Times are "HH:mm:ss".
 */
export interface OwnerRestaurantUpdateRequest {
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
  pdfURL: Base64FilePayload | null;
  logoURL: Base64FilePayload | null;
  coverURL: Base64FilePayload | null;
  fromTime: string;
  toTime: string;
  /** Never null: PUT returns 400 for `notes: null`; send "" when empty. */
  notes: string;
  isVisable: boolean;
  /** 1 restaurant delivery, 2 delivery company, 3 both. */
  deliverymthod: number;
  /** Linked companies (empty for method 1). */
  deliveryCompanyIds: number[];
}
