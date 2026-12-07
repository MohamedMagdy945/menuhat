import { DeliveryDriverDocumentKey } from './delivery-driver-document-key.model';

/** Display definition of one driver document photo. */
export interface DeliveryDriverDocument {
  key: DeliveryDriverDocumentKey;
  label: string;
  icon: string;
}
