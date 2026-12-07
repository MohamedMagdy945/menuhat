/**
 * PUT /DeliveryCompany/drivers/{id} (Swagger: UpdateDeliveryDriverDto).
 * `newPassword` null keeps the current password. Document fields: the existing backend path (unchanged),
 * a data URL (new photo) or null (removed).
 */
export interface DeliveryDriverUpdateRequest {
  nameAr: string;
  nameEn: string | null;
  phone: string;
  username: string;
  newPassword: string | null;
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
