import { ADMIN_API_ENDPOINTS } from './admin-api.constants';
import { DASHBOARD_API_ENDPOINTS } from './dashboard-api.constants';
import { DELIVERY_API_ENDPOINTS } from './delivery-api.constants';
import { USER_API_ENDPOINTS } from './user-api.constants';

/**
 * Unified constant containing every backend API endpoint used across Menuhat,
 * grouped by audience (`user`, `dashboard`, `admin`, `delivery`).
 */
export const API_ENDPOINTS = {
  user: USER_API_ENDPOINTS,
  dashboard: DASHBOARD_API_ENDPOINTS,
  admin: ADMIN_API_ENDPOINTS,
  delivery: DELIVERY_API_ENDPOINTS,
} as const;
