import { environment } from '../environments/environment';

/**
 * Centralized API endpoints for delivery companies and drivers
 * (same pattern as USER_API_ENDPOINTS / DASHBOARD_API_ENDPOINTS / ADMIN_API_ENDPOINTS).
 * Entries documented with "+ `/{x}`" are bases: the caller appends that segment.
 */
export const DELIVERY_API_ENDPOINTS = {
  // ---------- Auth & onboarding ----------
  /** POST ?IsDelivery=false|true — company or driver login. */
  login: `${environment.apiUrl}/DeliveryCompany/login`,
  /** POST — step 1 email OTP for delivery company registration. */
  sendRegisterOtp: `${environment.apiUrl}/DeliveryCompany/SendGamilOtp`,
  /** POST — step 2 validate email OTP. */
  validateRegisterOtp: `${environment.apiUrl}/DeliveryCompany/ValidateGamilOtp`,
  /** GET ?gmail= — admin approval status (`true` / `false`). */
  checkActivation: `${environment.apiUrl}/DeliveryCompany/CheckActivation`,
  /** POST — step 3 register delivery company. */
  registerCompany: `${environment.apiUrl}/DeliveryCompany/Register`,

  // ---------- Company & driver orders ----------
  /** GET company orders; + `/{orderId}/assign-driver/{driverId}` PUT (query `deliveryService`). */
  orders: `${environment.apiUrl}/DeliveryCompany/orders`,
  /** GET — active drivers available for assignment. */
  activeDrivers: `${environment.apiUrl}/DeliveryCompany/drivers/active`,
  /** GET — active orders assigned to the signed-in driver. */
  driverMyOrders: `${environment.apiUrl}/DeliveryCompany/driver/my-orders`,
  /** + `/{orderId}` (POST, no body) — driver confirms delivery (status 3 → 4). */
  completeOrder: `${environment.apiUrl}/MenusOrders/Complete`,

  // ---------- Drivers (المناديب) ----------
  /** GET ?search= / POST; + `/{id}` GET / PUT / DELETE. */
  drivers: `${environment.apiUrl}/DeliveryCompany/drivers`,

  // ---------- Profile ----------
  /** GET / PUT — signed-in delivery company profile. */
  profile: `${environment.apiUrl}/DeliveryCompany/profile`,
} as const;
