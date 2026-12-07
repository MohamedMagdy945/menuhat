/**
 * POST /DeliveryCompany/drivers (Swagger: CreateDeliveryDriverDto).
 * Required: nameAr, phone, username, password (min 6). Document fields: data URL of a new photo or null.
 */
export interface DeliveryDriverCreateRequest {
  nameAr: string;
  nameEn: string | null;
  phone: string;
  username: string;
  password: string;
  nationalId: string | null;
  drivingLicenseNumber: string | null;
  vehicleNumber: string | null;
  guaranteeFormLocation: string | null;
  nationalIdURL: string | null;
  drivingLicenseURL: string | null;
  vehicleLicenseURL: string | null;
  criminalRecordURL: string | null;
  responsibilityFormURL: string | null;
  guaranteeFormURL: string | null;
  isActive: boolean;
}
