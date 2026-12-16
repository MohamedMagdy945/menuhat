import { environment } from '../environments/environment';

/**
 * Centralized API endpoints for the customer side and sign-in / sign-up
 * (same idea as DASHBOARD_API_ENDPOINTS / ADMIN_API_ENDPOINTS).
 * Entries documented with "+ `/{x}`" are bases: the caller appends that segment.
 * Swagger: http://192.168.1.150:500/swagger/index.html
 */
export const USER_API_ENDPOINTS = {
  // ---------- Auth ----------
  login: `${environment.apiUrl}/Auth/login`,
  /** Email OTP: `{ email, appId, isForRegister }` (sign-up and forgotten password). */
  sendOtp: `${environment.apiUrl}/Auth/SendOtp`,
  validateOtp: `${environment.apiUrl}/Auth/ValidateOtp`,
  register: `${environment.apiUrl}/Auth/register`,
  forgetPassword: `${environment.apiUrl}/Auth/forgetPassword`,
  changePassword: `${environment.apiUrl}/Auth/changePassword`,
  /** Owner check after login: fails / isSuccess false when there is no restaurant yet. */
  ownerDashboard: `${environment.apiUrl}/Dashboard`,

  // ---------- Phone verification ----------
  receivePhoneVerification: `${environment.apiUrl}/PhoneVerifications/RecievePhoneVerification`,
  checkPhoneVerified: `${environment.apiUrl}/PhoneVerifications/CheckVerified`,
  /** + `/{appId}` → `{ result: string[] }` (the user's verified numbers). */
  phoneNumbersForUser: `${environment.apiUrl}/PhoneVerifications/GetAllNumbersForUser`,

  // ---------- Common data (dropdowns) ----------
  governments: `${environment.apiUrl}/CommonData/FillGovernmentsDropdown`,
  /** + `/{governmentId}` */
  cities: `${environment.apiUrl}/CommonData/FillCitiesDropdown`,
  orderStatuses: `${environment.apiUrl}/CommonData/FillOrderStatusDropdown`,
  menuOrderStatuses: `${environment.apiUrl}/CommonData/FillMenuOrderStatusDropdown`,
  orderTypes: `${environment.apiUrl}/CommonData/FillOrderTypesDropdown`,
  fields: `${environment.apiUrl}/CommonData/FillFieldsDropdown`,
  orderConditions: `${environment.apiUrl}/CommonData/FillOrderConditionsDropdown`,
  currentSettings: `${environment.apiUrl}/MenuhatSettings/GetCurrentSettings`,

  // ---------- Home ----------
  homeTop: `${environment.apiUrl}/EMHome/GetAllTop`,
  mostRequested: `${environment.apiUrl}/EMHome/Mostrequested`,

  // ---------- Restaurants ----------
  /** POST: create the owner's restaurant; GET: paged search. */
  clientsMenus: `${environment.apiUrl}/ClientsMenus`,
  /** + `/{serial}` — restaurant page (menu + categories). */
  restaurantMenus: `${environment.apiUrl}/ClientsMenus/GetMenus`,
  mostPopularProducts: `${environment.apiUrl}/ClientsMenus/GetMostPopularProducts`,
  /** + `/{serial}` */
  topFiveRates: `${environment.apiUrl}/ClientsMenus/GetTopFiveRates`,
  addEditRate: `${environment.apiUrl}/EMRates/AddEditRate`,
  /** + `/menu/{menuId}` (albums) or `/{albumId}/images`. */
  albums: `${environment.apiUrl}/Albums`,
  restaurantsByGovAndCity: `${environment.apiUrl}/EMHomeApp/GetByGovAndCity`,
  topVisitedRestaurants: `${environment.apiUrl}/EMHomeApp/GetTopVisits`,
  nearestRestaurants: `${environment.apiUrl}/EMHomeApp/GetNearest`,
  topRatedRestaurants: `${environment.apiUrl}/EMHomeApp/GetTopRates`,
  trendingRestaurants: `${environment.apiUrl}/EMHomeApp/GetTrends`,

  // ---------- Products & favorites ----------
  /** GET (list) or + `/{id}` (one product). */
  menuProducts: `${environment.apiUrl}/MenuProducts`,
  favorites: `${environment.apiUrl}/MenuProductsFavorites/GetUPFavouriteByUserId`,
  /** POST to add; + `/{menuProductId}` DELETE to remove. */
  favoritesBase: `${environment.apiUrl}/MenuProductsFavorites`,

  // ---------- Cart & orders ----------
  cart: `${environment.apiUrl}/CartMenus/GetCartsByUserId`,
  addToCart: `${environment.apiUrl}/CartMenus/AddItemsToCart`,
  /** + `/{cartItemId}` — DELETE one cart line. */
  cartItem: `${environment.apiUrl}/CartMenus`,
  /** POST an order; + `/Order/{menuId}` for one restaurant's cart. */
  menusOrders: `${environment.apiUrl}/MenusOrders`,
  myOrders: `${environment.apiUrl}/EMHome/GetMyOrders`,
  /** + `/{serialOrder}` */
  undoOrder: `${environment.apiUrl}/MenusOrders/UndoOrder`,

  // ---------- Addresses ----------
  userAddresses: `${environment.apiUrl}/Profile/GetAddressByUserId`,
  addAddress: `${environment.apiUrl}/UsersAddress`,
  /** + `/{id}` */
  updateAddress: `${environment.apiUrl}/Profile/PutAddress`,
  /** + `/{id}` */
  deleteAddress: `${environment.apiUrl}/Profile/DeleteAddress`,

  // ---------- Profile ----------
  profile: `${environment.apiUrl}/Profile/GetProfileByUserId`,
  updateProfile: `${environment.apiUrl}/Profile/PutProfile`,
  updateProfilePhoto: `${environment.apiUrl}/Profile/UpdatePhoto`,
  deleteProfilePhoto: `${environment.apiUrl}/Profile/DeletePhoto`,
  deleteAccount: `${environment.apiUrl}/Profile/DeleteAccount`,

  // ---------- Subscriptions (followed restaurants) ----------
  mySubscribedMenus: `${environment.apiUrl}/EMHome/GetMyMenus`,
  /** + `/{menuId}` */
  subscribe: `${environment.apiUrl}/EMHome/Subscribe`,
  /** + `/{menuId}` */
  unsubscribe: `${environment.apiUrl}/EMHome/Unsubscribe`,

  // ---------- Notifications ----------
  /** GET (paged); + `/{id}` DELETE one. */
  notifications: `${environment.apiUrl}/notifications`,
  allNotifications: `${environment.apiUrl}/notifications/GetAllNotifications`,
  markAllNotificationsRead: `${environment.apiUrl}/notifications/MarkAllNotificationAsRead`,
  deleteAllNotifications: `${environment.apiUrl}/notifications/DeleteAllNotifications`,
} as const;
