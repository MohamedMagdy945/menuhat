/** One entry of `deliveryCompanies` in GET /ClientsMenus/{id}. */
export interface RestaurantDeliveryCompany {
  /** Link id (restaurant ↔ company). */
  id: number;
  /** The company id sent to POST /MenusOrders/Receive/{id}?deliveryCompanyId=. */
  deliveryCompanyId: number;
  nameAr: string;
  nameEn: string;
  logoUrl: string | null;
  effectiveCommission: number;
  isActive: boolean;
}
