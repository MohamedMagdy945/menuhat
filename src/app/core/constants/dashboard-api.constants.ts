import { environment } from '../environments/environment';

/**
 * Centralized API endpoints for the Restaurant Owner Dashboard
 * Provided by Swagger: http://192.168.1.150:500/swagger/index.html
 */
export const DASHBOARD_API_ENDPOINTS = {
  // Orders Endpoints
  ownerMenusOrders: `${environment.apiUrl}/MenusOrders/GetOrdersOfMenusByUId`,
  /** + restaurant serial appended directly: /MenusOrders/GetAllOrder{serial} */
  ownerAllOrders: `${environment.apiUrl}/MenusOrders/GetAllOrder`,
  ownerGetOrderDetails: `${environment.apiUrl}/MenusOrders/GetOrderDetails`,
  /** + `/{id}` — full order for the owner: customer, status, products (`details`) + additions. */
  ownerGetOrderAndDetails: `${environment.apiUrl}/MenusOrders/GetOrderAndDetails`,
  /** + `/{id}`, query `DeliveryService` (own delivery cost) or `deliveryCompanyId`. */
  receiveOwnerOrder: `${environment.apiUrl}/MenusOrders/Receive`,
  /** + `/{id}`, body `{ refuseReason }` — reject an order. */
  cancelOwnerOrder: `${environment.apiUrl}/MenusOrders/Cancel`,
  /** + `/{id}` — "تم الشحن": status 2 (preparing) → 3 (on the way). No body. */
  shipOwnerOrder: `${environment.apiUrl}/MenusOrders/Deliver`,
  /** + `/{id}` — "مكتمل": takeaway / dine-in order handed over, status 2 (preparing) → 4 (completed). No body. */
  completeOwnerOrder: `${environment.apiUrl}/MenusOrders/Complete`,

  // Restaurant & delivery Endpoints
  /**
   * + `/{restaurantId}`: GET details (incl. `delivryMethod`, `deliveryCompanies`),
   * PUT update (ClientsMenusDTO).
   */
  clientsMenus: `${environment.apiUrl}/ClientsMenus`,
  /** PUT, no body — the logged-in owner's menu (from the token): open / closed for orders. */
  menuSetOpen: `${environment.apiUrl}/ClientsMenus/SetOpen`,
  menuSetClose: `${environment.apiUrl}/ClientsMenus/SetClose`,
  /** PUT, no body — the logged-in owner's menu: shown to / hidden from customers. */
  menuSetVisible: `${environment.apiUrl}/ClientsMenus/SetVisable`,
  menuSetHidden: `${environment.apiUrl}/ClientsMenus/SetUnVisable`,
  /** Every delivery company the owner can link: `[{ id, nameAr }]`. */
  allDeliveryCompanies: `${environment.apiUrl}/CommonData/GetAllDeliveryCompanies`,
  /** 1 restaurant delivery, 2 delivery company, 3 both. */
  deliveryMethods: `${environment.apiUrl}/EMHome/getAllDeliveryMthods`,

  // Categories Endpoints
  /** + `/{id}` GET / PUT / DELETE; + `/{restaurantSerial}` POST = «إضافة قسم رئيسي». */
  menuMainCategories: `${environment.apiUrl}/MenuMainCategories`,
  menuMainCategoriesGetAll: `${environment.apiUrl}/MenuMainCategories/GetAll`,
  menuSubCategories: `${environment.apiUrl}/MenuSubCategories`,
  menuSubCategoriesGetAll: `${environment.apiUrl}/MenuSubCategories/GetAll`,
  menuProducts: `${environment.apiUrl}/MenuProducts`,
  addMenuProduct: `${environment.apiUrl}/MenuProducts/AddMenuProduct`,
  /** + `/{restaurantSerial}`: POST { productId, discount (%), fromTime, toTime } — «خصم». */
  addMenuProductOffer: `${environment.apiUrl}/MenuProductsOffers/AddMenuProductOffer`,
  updateMenuProductPriceOffer: `${environment.apiUrl}/MenuProductsOffers/UpdateMenuProductPriceOffer`,
  products: `${environment.apiUrl}/Products`,
  suggestSystemImages: `${environment.apiUrl}/Products/SuggestSystemImages`,

  // Dashboard & Reports Endpoints
  ownerDashboard: `${environment.apiUrl}/Dashboard`,
  ownerProductStats: `${environment.apiUrl}/Reports/product-stats`,
  ownerDailyMenuOrders: `${environment.apiUrl}/Reports/DailyMenuOrders`,
  ownerMenuOwnerReports: `${environment.apiUrl}/Reports/MenuOwnerReports`,

  // Profile & Media Endpoints
  ownerProfileMenu: `${environment.apiUrl}/Profile/menu`,
  albums: `${environment.apiUrl}/Albums/menu`,
  baseAlbums: `${environment.apiUrl}/Albums`,
  selectProfilePicture: `${environment.apiUrl}/ClientsMenus/profile/select`,
  selectCoverPicture: `${environment.apiUrl}/ClientsMenus/cover/select`,

  // Subscriptions (LicensePricing) Endpoints
  /** Plans: `[{ id, licenseTypeId, licenseTypeName, price }]`. */
  subscriptionPlans: `${environment.apiUrl}/LicensePricing/GetServicePricing`,
  /** The owner's subscription / free-trial status. */
  subscriptionInfo: `${environment.apiUrl}/LicensePricing/GetRequestInfo`,
  /** POST `{ licenseTypeId, pricingId }`. */
  subscriptionRequest: `${environment.apiUrl}/LicensePricing/SubscriptionRequest`,
  /** Delivery company status (same shape as GetRequestInfo). */
  deliverySubscriptionInfo: `${environment.apiUrl}/LicensePricing/GetDeliveryCompanyRequestInfo`,
  /** Delivery company POST `{ licenseTypeId, pricingId }`. */
  deliverySubscriptionRequest: `${environment.apiUrl}/LicensePricing/SubscriptionDeliveryCompanyRequest`,

  // Support & Complaints Endpoints
  /** POST { id, title, discription, phone, email, menuId, base64Images } — new complaint */
  /** POST = new complaint; GET ?SortField=id = the owner's complaints («الشكاوى»). */
  complaints: `${environment.apiUrl}/SupportComplaints`,
  /** + `/{id}` — one complaint with `images` (details modal). */
  complaintDetails: `${environment.apiUrl}/SupportComplaints/GetSupportComplaint`,
} as const;
