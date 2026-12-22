import { environment } from '../environments/environment';

/**
 * Centralized API endpoints for the platform Admin Panel.
 * Swagger: http://192.168.1.150:500/swagger/index.html
 */
export const ADMIN_API_ENDPOINTS = {
  /** GET → AdminDashboardStats */
  dashboardStats: `${environment.apiUrl}/Admin/GetDashboardStats`,
  /** GET (no params; admin token) → { result: AdminTopVisitedRestaurant } — the most visited restaurant */
  topVisits: `${environment.apiUrl}/Admin/GetTopVisits`,
  /** GET (paged, filterable) → AdminMenusResponse */
  allMenus: `${environment.apiUrl}/Admin/GetAllMenu`,
  /** GET /{id} → { result: menu (has orderConditionId, no address), rank, totalCount } */
  menuById: `${environment.apiUrl}/Admin/GetMenu`,
  /** GET /{serial} → AdminMenuBySerial ({ main, details }); 204 (empty body) when not found */
  menuBySerial: `${environment.apiUrl}/Admin/GetMenus`,
  /** GET → AdminMenuPreparedInsert (next id / number before adding a menu) */
  preparedForInsertMenu: `${environment.apiUrl}/Admin/PreparedForInsertMenu`,
  /** POST ← AdminMenuCreateRequest. userId must be an owner without a menu (one menu per owner). */
  createMenu: `${environment.apiUrl}/Admin/PostMenu`,
  /** PUT /{id} ← AdminMenuUpdateRequest */
  updateMenu: `${environment.apiUrl}/Admin/PutMenu`,
  /** PUT /{id} ← AdminMenuFilePayload (data URL) — menu PDF/image. Note the backend spelling. */
  updateMenuPdf: `${environment.apiUrl}/Admin/UpdatePdfURMenuL`,
  /** PUT /{id} ← AdminMenuFilePayload (data URL) — logo */
  updateMenuLogo: `${environment.apiUrl}/Admin/UpdateLogoURLMenu`,
  /** DELETE /{id} — removes the menu PDF/image */
  deleteMenuPdf: `${environment.apiUrl}/Admin/DeletePdfURLMenu`,
  /** DELETE /{id} — removes the logo */
  deleteMenuLogo: `${environment.apiUrl}/Admin/DeleteLogoURLMenu`,
  /** DELETE /{id} — soft delete (restorable, counted as deleted in the stats) */
  softDeleteMenu: `${environment.apiUrl}/Admin/SoftDeleteMenu`,
  /** GET (paged, SortField required) → AdminDeletedMenusResponse */
  deletedMenus: `${environment.apiUrl}/Admin/GetDeletedMenus`,
  /** PUT /{id} — restores a soft-deleted restaurant menu */
  restoreMenu: `${environment.apiUrl}/Admin/RestoreMenu`,
  /** PUT /{serial} — shows the restaurant to customers */
  setMenuVisible: `${environment.apiUrl}/Admin/SetVisable`,
  /** PUT /{serial} — hides the restaurant from customers */
  setMenuHidden: `${environment.apiUrl}/Admin/SetUnVisable`,
  /** PUT /{serial} — opens the restaurant for orders */
  setMenuOpen: `${environment.apiUrl}/Admin/SetOpen`,
  /** PUT /{serial} — closes the restaurant (no orders) */
  setMenuClose: `${environment.apiUrl}/Admin/SetClose`,

  // ---------- Restaurant albums ----------
  /** GET /{menuId} → RestaurantAlbum[] (AlbumVM[]) */
  albumsByMenu: `${environment.apiUrl}/Admin/GetAlbumsByMenu`,
  /** GET /{albumId}?Page=&PageSize= → RestaurantAlbumImagesResponse (StringPaginatedList) */
  albumImages: `${environment.apiUrl}/Admin/GetAlbumImages`,
  /** POST /{menuId} ← AdminAlbumCreateRequest (AlbumDto) → 204 */
  addAlbum: `${environment.apiUrl}/Admin/AddAlbum`,
  /** POST /{albumId} ← AdminAddAlbumImagesRequest (AddAlbumImagesDto) → 204 */
  addAlbumImages: `${environment.apiUrl}/Admin/AddAlbumImages`,
  /** PUT /{albumId} ← AdminAlbumUpdateRequest (UpdateAlbumDto) → 204 */
  updateAlbum: `${environment.apiUrl}/Admin/UpdateAlbum`,
  /** DELETE ← AdminDeleteAlbumsRequest (DeleteAlbumsDto { ids }) → 204 */
  deleteAlbums: `${environment.apiUrl}/Admin/DeleteAlbums`,
  /** DELETE /{albumId} ← AdminDeleteAlbumImagesRequest (DeleteAlbumImagesDto { images }) → 204 */
  deleteAlbumImages: `${environment.apiUrl}/Admin/DeleteAlbumImages`,

  // ---------- Main categories ----------
  /** GET (paged) ?SortField=Id&PageNumber&PageSize&SearchValue&MenuId → AdminCategoriesResponse.
   *  SearchValue matches the Arabic name, description and restaurant name (not name_En). */
  allMainCategories: `${environment.apiUrl}/Admin/GetAllMainCategory`,
  /** GET /{id} → { result: AdminCategory, rank, totalCount }; 404 when missing */
  mainCategoryById: `${environment.apiUrl}/Admin/GetMainCategory`,
  /** GET → { id, rank, totalCount } before adding a category */
  preparedForInsertMainCategory: `${environment.apiUrl}/Admin/PreparedForInsertMainCategory`,
  /** POST /{menuSerial} ← AdminCategoryCreateRequest (name required — null crashes with 500) */
  createMainCategory: `${environment.apiUrl}/Admin/PostMainCategory`,
  /** PUT /{id} ← AdminCategoryUpdateRequest */
  updateMainCategory: `${environment.apiUrl}/Admin/PutMainCategory`,
  /** PUT /{id} ← { base64String: dataUrl } (raw base64 stores an empty path) */
  updateMainCategoryPhoto: `${environment.apiUrl}/Admin/UpdatePhotoMainCategory`,
  /** DELETE /{id} — removes the photo only */
  deleteMainCategoryPhoto: `${environment.apiUrl}/Admin/DeletePhotoMainCategory`,
  /** DELETE /{id} — removes the category */
  deleteMainCategory: `${environment.apiUrl}/Admin/DeleteMainCategory`,

  // ---------- Sub categories ----------
  /** GET (paged) ?SortField=Id&PageNumber&PageSize&SearchValue&MenuCategoryId → AdminSubCategoriesResponse */
  allSubCategories: `${environment.apiUrl}/Admin/GetAllSubCategory`,
  /** GET /{subId} → { result: AdminSubCategory, rank, totalCount } (one sub by its own id); 404 when missing */
  subCategoryById: `${environment.apiUrl}/Admin/GetSubCategory`,
  /** GET → { id, rank, totalCount } before adding a sub category */
  preparedForInsertSubCategory: `${environment.apiUrl}/Admin/PreparedForInsertSubCategory`,
  /**
   * POST /{menuSerial} ← AdminSubCategoryCreateRequest. The backend does NOT check that
   * menuCategoryId belongs to that restaurant — always use the main category's own restaurant serial.
   */
  createSubCategory: `${environment.apiUrl}/Admin/PostSubCategory`,
  /** PUT /{id} ← AdminSubCategoryUpdateRequest */
  updateSubCategory: `${environment.apiUrl}/Admin/PutSubCategory`,
  /** PUT /{id} ← { base64String: dataUrl } (raw base64 stores an empty path) */
  updateSubCategoryPhoto: `${environment.apiUrl}/Admin/UpdatePhotoSubCategory`,
  /** DELETE /{id} — removes the photo only */
  deleteSubCategoryPhoto: `${environment.apiUrl}/Admin/DeletePhotoSubCategory`,
  /** DELETE /{id} — removes the sub category */
  deleteSubCategory: `${environment.apiUrl}/Admin/DeleteSubCategory`,

  // ---------- Products ----------
  /**
   * GET (paged) ?SortField=Id&SortDirection&PageNumber&PageSize&SearchValue&MenuId&MenuCategoryId&MenuSubCategoryId
   * → { listWithDetails: AdminProduct[], itemsCount, totalPages }. SearchValue matches the Arabic product name only.
   */
  allProducts: `${environment.apiUrl}/Admin/GetAllProducts`,
  /** GET /{id} → { result: [AdminProductRecord], rank, totalCount } (an array of one); 404 when missing */
  productById: `${environment.apiUrl}/Admin/GetProduct`,
  /** GET → { id, rank, totalCount } before adding a product */
  preparedForInsertProduct: `${environment.apiUrl}/Admin/PreparedForInsertProduct`,
  /** POST /{menuSerial} ← AdminProductRequest (sizes in `details`, photo as a data URL) */
  createProduct: `${environment.apiUrl}/Admin/AddMenuProduct`,
  /** PUT /{id} ← AdminProductRequest */
  updateProduct: `${environment.apiUrl}/Admin/UpdateMenuProduct`,
  /** POST ?MenuProductId= ← AdminProductPriceRequest — adds one size/price to a product */
  addProductPrice: `${environment.apiUrl}/Admin/AddMenuProductPrice`,
  /** DELETE /{id} — removes one size/price (detail id) */
  deleteProductPrice: `${environment.apiUrl}/Admin/DeleteProductPrice`,
  /** PUT /{id} ← { base64String: dataUrl } */
  updateProductPhoto: `${environment.apiUrl}/Admin/UpdatePhotoProduct`,
  /** DELETE /{id} — removes the photo only */
  deleteProductPhoto: `${environment.apiUrl}/Admin/DeletePhotoProduct`,
  /** DELETE /{id} — removes the product */
  deleteProduct: `${environment.apiUrl}/Admin/DeleteProduct`,

  // ---------- Users ----------
  /** GET (paged) ?SortField=id&PageNumber&PageSize&SearchValue&UserTypeId&GovernmentId&CityId
   *  → { items: AdminUser[], itemsCount, totalPages } */
  allUsers: `${environment.apiUrl}/Admin/GetUsers`,
  /** POST ← AdminAddUserRequest — creates a new user */
  addUser: `${environment.apiUrl}/Admin/AddUser`,
  /** PUT /{id}?addressId= ← AdminUpdateUserRequest — updates a user */
  updateUser: `${environment.apiUrl}/Admin/UpdateUser`,
  /** DELETE /{id} — removes the user */
  deleteUser: `${environment.apiUrl}/Admin/DeleteUser`,
  /** GET /{id} — one user (AdminUser shape; may be wrapped in `result`) */
  userById: `${environment.apiUrl}/Admin/GetUserById`,
  /** GET (paged) ?SortField=id&PageNumber&PageSize&UserId — menus owned by a user */

  // ---------- Orders ----------
  /** GET (paged) ?SortField=id&SortDirection&PageNumber&PageSize&SearchValue&MenuId&UserId → { items, itemsCount, totalPages } */
  allOrders: `${environment.apiUrl}/Admin/GetAllOrders`,

  // ---------- Complaints ----------
  /** GET (paged) ?SortField=id&SortDirection&PageNumber&PageSize&SearchValue&DateFrom&DateTo */
  complaints: `${environment.apiUrl}/Admin/GetComplaintSupport`,
  /** GET /{id} — one complaint (SupportComplaints controller; admin has no own endpoint) */
  complaintById: `${environment.apiUrl}/SupportComplaints/GetSupportComplaint`,
  /** GET ?ComplaintId= — images attached to one complaint */
  complaintImages: `${environment.apiUrl}/Admin/GetSupportComplaintImages`,
  /** GET — complaint statuses dropdown (public) */
  complaintStatuses: `${environment.apiUrl}/CommonData/FillComplaintStatusesDropdown`,

  // ---------- System images (image library products pick from by keyword) ----------
  /** GET ?searchModel= — all system images (optionally filtered by text) */
  systemImages: `${environment.apiUrl}/Admin/GetAllSystemImage`,
  /** POST SystemImageDTO — adds one system image with its names / category / keywords */
  addSystemImage: `${environment.apiUrl}/Admin/AddCategoriesKeywords`,
  /** POST multipart/form-data { file } — imports categories / keywords / images from an Excel sheet */
  importSystemImages: `${environment.apiUrl}/Admin/ImportCategoriesImages`,

  // ---------- Permissions (super admin only) ----------
  /** GET → AdminPermission[] ({ id, caption }) — the Menuhat admin sections that take permissions */
  allPermissions: `${environment.apiUrl}/UsersPermissions/GetAllPermission`,
  /** GET ?UserId → AdminUserPermissions ({ userId, perms }); perms also holds other systems' menus */
  userPermissions: `${environment.apiUrl}/UsersPermissions`,
  /** POST ← AdminUserPermissions — saves the user's Menuhat permissions */
  setUserPermissions: `${environment.apiUrl}/UsersPermissions/SetUserPermissionsMenuhat`,

  // ---------- Delivery companies ----------
  /** GET (paged) ?SortField=id&SortDirection&PageNumber&PageSize&SearchValue&IsActive&IntegrationType
   *  → AdminDeliveryCompaniesResponse */
  allDeliveryCompanies: `${environment.apiUrl}/Admin/GetAllDeliveryCompanies`,
  /** GET /{id} → AdminDeliveryCompany */
  deliveryCompanyById: `${environment.apiUrl}/Admin/GetDeliveryCompanyById`,
  /** POST ← AdminDeliveryCompanyCreateRequest (AddDeliveryCompanyDTO) */
  addDeliveryCompany: `${environment.apiUrl}/Admin/AddDeliveryCompany`,
  /** PUT /{id} ← AdminDeliveryCompanyUpdateRequest (UpdateDeliveryCompanyDTO) */
  updateDeliveryCompany: `${environment.apiUrl}/Admin/UpdateDeliveryCompany`,
  /** PUT /{id} — toggles isActive on a delivery company (no body) */
  toggleDeliveryCompanyActive: `${environment.apiUrl}/Admin/ToggleDeliveryCompanyActive`,
  /** DELETE /{id} — soft-deletes a delivery company */
  deleteDeliveryCompany: `${environment.apiUrl}/Admin/DeleteDeliveryCompany`,
  /** PUT /{id} — restores a deleted delivery company (no body) */
  restoreDeliveryCompany: `${environment.apiUrl}/Admin/RestoreDeliveryCompany`,
  /** GET ?status= → AdminDeliveryRequestsResponse ({ message, data }) */
  deliveryRequests: `${environment.apiUrl}/Admin/GetDeliveryRequests`,
  /** PUT ← raw JSON integer company id (application/json) — approves/reviews a pending request */
  reviewDeliveryRequest: `${environment.apiUrl}/Admin/ReviewDeliveryRequest`,
} as const;
