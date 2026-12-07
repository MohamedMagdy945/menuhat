/** Driver (مندوب) of the signed-in delivery company — GET /DeliveryCompany/drivers[/{id}]. */
export interface DeliveryDriver {
  id: number;
  deliveryCompanyId: number;
  nameAr: string;
  nameEn: string | null;
  phone: string;
  username: string;
  /** Returned by the backend but never shown or sent back. */
  password?: string | null;
  nationalId: string | null;
  drivingLicenseNumber: string | null;
  vehicleNumber: string | null;
  guaranteeFormLocation: string | null;
  /** Document photos: backend paths like `/DeliveryPhotos/x.png` (served under filesUrl). */
  nationalIdURL: string | null;
  drivingLicenseURL: string | null;
  vehicleLicenseURL: string | null;
  criminalRecordURL: string | null;
  responsibilityFormURL: string | null;
  guaranteeFormURL: string | null;
  isActive: boolean;
  isDeleted: boolean;
  createDate: string;
}
