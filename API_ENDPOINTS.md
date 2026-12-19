# Menuhat — All Used API Endpoints

Consolidated reference of every backend endpoint used by the Menuhat Angular frontend.
All paths are relative to `environment.apiUrl` (except external reverse geocoding).

## Base URLs by Environment

| Environment | `apiUrl` | `filesUrl` | `reportsUrl` |
|---|---|---|---|
| Production ([environment.ts](src/app/core/environments/environment.ts)) | `https://api.zahran4it.com/api` | `https://api.zahran4it.com/UploadedFiles` | `https://api.zahran4it.com` |
| Development ([environment.development.ts](src/app/core/environments/environment.development.ts)) | `http://zits.ddns.net:500/api` | `http://zits.ddns.net:500/UploadedFiles` | `http://zits.ddns.net:500` |
| Local LAN ([environment.local.ts](src/app/core/environments/environment.local.ts)) | `http://192.168.1.150:500/api` | `http://192.168.1.150:500/UploadedFiles` | `http://192.168.1.150:500` |

## Source Constant Files

- [user-api.constants.ts](src/app/core/constants/user-api.constants.ts) — `USER_API_ENDPOINTS`
- [dashboard-api.constants.ts](src/app/core/constants/dashboard-api.constants.ts) — `DASHBOARD_API_ENDPOINTS`
- [admin-api.constants.ts](src/app/core/constants/admin-api.constants.ts) — `ADMIN_API_ENDPOINTS`
- [delivery-api.constants.ts](src/app/core/constants/delivery-api.constants.ts) — `DELIVERY_API_ENDPOINTS`

---

## 1. Customer, Auth & Common Data (`USER_API_ENDPOINTS`)

### Auth & Account
| Key | Endpoint | Notes |
|---|---|---|
| `login` | `/Auth/login` | Customer / owner / admin sign-in |
| `sendOtp` | `/Auth/SendOtp` | Email OTP (`{ email, appId, isForRegister }`) |
| `validateOtp` | `/Auth/ValidateOtp` | Verify email OTP |
| `register` | `/Auth/register` | Create user account |
| `forgetPassword` | `/Auth/forgetPassword` | Reset password with OTP |
| `changePassword` | `/Auth/changePassword` | Change authenticated user password |
| `ownerDashboard` | `/Dashboard` | Owner check after login (missing restaurant check) |

### Phone Verification
| Key | Endpoint | Notes |
|---|---|---|
| `receivePhoneVerification` | `/PhoneVerifications/RecievePhoneVerification` | Request / verify phone OTP |
| `checkPhoneVerified` | `/PhoneVerifications/CheckVerified` | Check if phone number is verified |
| `phoneNumbersForUser` | `/PhoneVerifications/GetAllNumbersForUser` | `+ /{appId}` → `{ result: string[] }` |

### Common Data (Lookups & Settings)
| Key | Endpoint | Notes |
|---|---|---|
| `governments` | `/CommonData/FillGovernmentsDropdown` | Governments dropdown |
| `cities` | `/CommonData/FillCitiesDropdown` | `+ /{governmentId}` |
| `orderStatuses` | `/CommonData/FillOrderStatusDropdown` | Order statuses dropdown |
| `menuOrderStatuses` | `/CommonData/FillMenuOrderStatusDropdown` | Menu order statuses (ids 1–6) |
| `orderTypes` | `/CommonData/FillOrderTypesDropdown` | Order types dropdown |
| `fields` | `/CommonData/FillFieldsDropdown` | Restaurant fields/categories |
| `orderConditions` | `/CommonData/FillOrderConditionsDropdown` | Order conditions dropdown |
| `currentSettings` | `/MenuhatSettings/GetCurrentSettings` | Public app settings, support phones, social & store links |

### Home & Discovery
| Key | Endpoint | Notes |
|---|---|---|
| `homeTop` | `/EMHome/GetAllTop` | All home restaurant sections in one call |
| `mostRequested` | `/EMHome/Mostrequested` | Most ordered products |
| `restaurantsByGovAndCity` | `/EMHomeApp/GetByGovAndCity` | Restaurants by user's city/governorate |
| `topVisitedRestaurants` | `/EMHomeApp/GetTopVisits` | Most visited restaurants |
| `nearestRestaurants` | `/EMHomeApp/GetNearest` | Nearest restaurants (`lat`, `lon`) |
| `topRatedRestaurants` | `/EMHomeApp/GetTopRates` | Top rated restaurants |
| `trendingRestaurants` | `/EMHomeApp/GetTrends` | Trending restaurants |

### Restaurants & Ratings
| Key | Endpoint | Notes |
|---|---|---|
| `clientsMenus` | `/ClientsMenus` | `POST` create owner restaurant; `GET` paged restaurant search |
| `restaurantMenus` | `/ClientsMenus/GetMenus` | `+ /{serial}` — restaurant details, categories & items |
| `mostPopularProducts` | `/ClientsMenus/GetMostPopularProducts` | `?serial=` — popular items for a restaurant |
| `topFiveRates` | `/ClientsMenus/GetTopFiveRates` | `+ /{serial}` — restaurant ratings |
| `addEditRate` | `/EMRates/AddEditRate` | Add / update restaurant review |
| `albums` | `/Albums` | `+ /menu/{menuId}` (albums) or `/{albumId}/images` |

### Products & Favorites
| Key | Endpoint | Notes |
|---|---|---|
| `menuProducts` | `/MenuProducts` | `GET` list / search, or `+ /{id}` product details |
| `favorites` | `/MenuProductsFavorites/GetUPFavouriteByUserId` | User's favorite products |
| `favoritesBase` | `/MenuProductsFavorites` | `POST` add favorite; `DELETE /{menuProductId}` remove |

### Cart & Customer Orders
| Key | Endpoint | Notes |
|---|---|---|
| `cart` | `/CartMenus/GetCartsByUserId` | Current user's cart grouped by restaurant |
| `addToCart` | `/CartMenus/AddItemsToCart` | `POST` full cart payload |
| `cartItem` | `/CartMenus` | `DELETE /{cartItemId}` remove one line |
| `menusOrders` | `/MenusOrders` | `POST` whole cart, or `+ /Order/{menuId}` single restaurant |
| `myOrders` | `/EMHome/GetMyOrders` | Customer order history (paged) |
| `undoOrder` | `/MenusOrders/UndoOrder` | `POST /{serialOrder}` cancel pending order |

### Addresses & Profile
| Key | Endpoint | Notes |
|---|---|---|
| `userAddresses` | `/Profile/GetAddressByUserId` | Customer delivery addresses |
| `addAddress` | `/UsersAddress` | `POST` add address |
| `updateAddress` | `/Profile/PutAddress` | `PUT /{id}` update address |
| `deleteAddress` | `/Profile/DeleteAddress` | `DELETE /{id}` delete address |
| `profile` | `/Profile/GetProfileByUserId` | User profile |
| `updateProfile` | `/Profile/PutProfile` | Update profile |
| `updateProfilePhoto` | `/Profile/UpdatePhoto` | Update profile photo |
| `deleteProfilePhoto` | `/Profile/DeletePhoto` | Delete profile photo |
| `deleteAccount` | `/Profile/DeleteAccount` | Delete user account |

### Restaurant Subscriptions & Notifications
| Key | Endpoint | Notes |
|---|---|---|
| `mySubscribedMenus` | `/EMHome/GetMyMenus` | `?lat&lon` — subscribed restaurants |
| `subscribe` | `/EMHome/Subscribe` | `POST /{menuId}` |
| `unsubscribe` | `/EMHome/Unsubscribe` | `POST /{menuId}` |
| `notifications` | `/notifications` | `GET` paged; `DELETE /{id}` |
| `allNotifications` | `/notifications/GetAllNotifications` | All notifications |
| `markAllNotificationsRead` | `/notifications/MarkAllNotificationAsRead` | Mark all read |
| `deleteAllNotifications` | `/notifications/DeleteAllNotifications` | Clear all |

---

## 2. Restaurant Owner Dashboard (`DASHBOARD_API_ENDPOINTS`)

### Orders
| Key | Endpoint | Notes |
|---|---|---|
| `ownerMenusOrders` | `/MenusOrders/GetOrdersOfMenusByUId` | Orders for authenticated owner |
| `ownerAllOrders` | `/MenusOrders/GetAllOrder` | `+ {serial}` (appended directly) |
| `ownerGetOrderDetails` | `/MenusOrders/GetOrderDetails` | Legacy order details |
| `ownerGetOrderAndDetails` | `/MenusOrders/GetOrderAndDetails` | `+ /{id}` — order + `details[]` + `additions[]` |
| `receiveOwnerOrder` | `/MenusOrders/Receive` | `POST /{id}` with `DeliveryService` or `deliveryCompanyId` |
| `cancelOwnerOrder` | `/MenusOrders/Cancel` | `POST /{id}` (`{ refuseReason }`) |
| `shipOwnerOrder` | `/MenusOrders/Deliver` | `POST /{id}` (status 2 → 3) |
| `completeOwnerOrder` | `/MenusOrders/Complete` | `POST /{id}` (status 2 → 4 for takeaway/dine-in) |

### Restaurant & Delivery Settings
| Key | Endpoint | Notes |
|---|---|---|
| `clientsMenus` | `/ClientsMenus` | `+ /{restaurantId}` `GET` / `PUT` |
| `menuSetOpen` | `/ClientsMenus/SetOpen` | `PUT` (token-scoped) |
| `menuSetClose` | `/ClientsMenus/SetClose` | `PUT` (token-scoped) |
| `menuSetVisible` | `/ClientsMenus/SetVisable` | `PUT` (token-scoped) |
| `menuSetHidden` | `/ClientsMenus/SetUnVisable` | `PUT` (token-scoped) |
| `allDeliveryCompanies` | `/CommonData/GetAllDeliveryCompanies` | Delivery companies list |
| `deliveryMethods` | `/EMHome/getAllDeliveryMthods` | 1 own delivery, 2 company, 3 both |

### Menu Categories, Sub-Categories, Products & Offers
| Key | Endpoint | Notes |
|---|---|---|
| `menuMainCategories` | `/MenuMainCategories` | `+ /{id}` `GET`/`PUT`/`DELETE`; `+ /{restaurantSerial}` `POST` |
| `menuMainCategoriesGetAll` | `/MenuMainCategories/GetAll` | List main categories |
| `menuSubCategories` | `/MenuSubCategories` | `+ /{id}` `GET`/`PUT`/`DELETE`; `+ /{restaurantSerial}` `POST` |
| `menuSubCategoriesGetAll` | `/MenuSubCategories/GetAll` | `?menuCategoryId=` |
| `menuProducts` | `/MenuProducts` | List/get/update/delete/visibility actions |
| `addMenuProduct` | `/MenuProducts/AddMenuProduct` | `POST` create product |
| `addMenuProductOffer` | `/MenuProductsOffers/AddMenuProductOffer` | `POST /{restaurantSerial}` |
| `updateMenuProductPriceOffer` | `/MenuProductsOffers/UpdateMenuProductPriceOffer` | `PUT /{restaurantSerial}` |
| `products` | `/Products` | Products base |
| `suggestSystemImages` | `/Products/SuggestSystemImages` | Suggested system images by keyword |

### Dashboard, Reports, Media, Subscriptions & Support
| Key | Endpoint | Notes |
|---|---|---|
| `ownerDashboard` | `/Dashboard` | Overview stats, restaurant & current orders |
| `ownerProductStats` | `/Reports/product-stats` | Most ordered products stats |
| `ownerDailyMenuOrders` | `/Reports/DailyMenuOrders` | Daily orders report |
| `ownerMenuOwnerReports` | `/Reports/MenuOwnerReports` | Owner sales reports |
| `ownerProfileMenu` | `/Profile/menu` | Owner profile menu |
| `albums` | `/Albums/menu` | Restaurant albums |
| `baseAlbums` | `/Albums` | Albums CRUD |
| `selectProfilePicture` | `/ClientsMenus/profile/select` | Select profile photo |
| `selectCoverPicture` | `/ClientsMenus/cover/select` | Select cover photo |
| `subscriptionPlans` | `/LicensePricing/GetServicePricing` | Shared owner & delivery pricing plans |
| `subscriptionInfo` | `/LicensePricing/GetRequestInfo` | Owner subscription / trial status |
| `subscriptionRequest` | `/LicensePricing/SubscriptionRequest` | `POST { licenseTypeId, pricingId }` |
| `deliverySubscriptionInfo` | `/LicensePricing/GetDeliveryCompanyRequestInfo` | Delivery company subscription status |
| `deliverySubscriptionRequest` | `/LicensePricing/SubscriptionDeliveryCompanyRequest` | `POST { licenseTypeId, pricingId }` |
| `complaints` | `/SupportComplaints` | `POST` new complaint; `GET` owner's complaints |
| `complaintDetails` | `/SupportComplaints/GetSupportComplaint` | `+ /{id}` |

---

## 3. Platform Admin Panel (`ADMIN_API_ENDPOINTS`)

### Dashboard & Restaurants
| Key | Endpoint | Notes |
|---|---|---|
| `dashboardStats` | `/Admin/GetDashboardStats` | Platform KPIs |
| `topVisits` | `/Admin/GetTopVisits` | Most visited restaurant |
| `allMenus` | `/Admin/GetAllMenu` | Paged & filterable restaurants |
| `menuById` | `/Admin/GetMenu` | `GET /{id}` |
| `menuBySerial` | `/Admin/GetMenus` | `GET /{serial}` |
| `preparedForInsertMenu` | `/Admin/PreparedForInsertMenu` | Next menu id/number |
| `createMenu` | `/Admin/PostMenu` | `POST` |
| `updateMenu` | `/Admin/PutMenu` | `PUT /{id}` |
| `updateMenuPdf` | `/Admin/UpdatePdfURMenuL` | `PUT /{id}` (data URL) |
| `updateMenuLogo` | `/Admin/UpdateLogoURLMenu` | `PUT /{id}` (data URL) |
| `deleteMenuPdf` | `/Admin/DeletePdfURLMenu` | `DELETE /{id}` |
| `deleteMenuLogo` | `/Admin/DeleteLogoURLMenu` | `DELETE /{id}` |
| `softDeleteMenu` | `/Admin/SoftDeleteMenu` | `DELETE /{id}` |
| `deletedMenus` | `/Admin/GetDeletedMenus` | `GET` paged deleted restaurants (`SortField` required) |
| `restoreMenu` | `/Admin/RestoreMenu` | `PUT /{id}` restore deleted restaurant |
| `setMenuVisible` | `/Admin/SetVisable` | `PUT /{serial}` |
| `setMenuHidden` | `/Admin/SetUnVisable` | `PUT /{serial}` |
| `setMenuOpen` | `/Admin/SetOpen` | `PUT /{serial}` |
| `setMenuClose` | `/Admin/SetClose` | `PUT /{serial}` |

### Categories, Sub-Categories & Products
| Key | Endpoint | Notes |
|---|---|---|
| `allMainCategories` | `/Admin/GetAllMainCategory` | Paged main categories |
| `mainCategoryById` | `/Admin/GetMainCategory` | `GET /{id}` |
| `preparedForInsertMainCategory` | `/Admin/PreparedForInsertMainCategory` | Next id/rank |
| `createMainCategory` | `/Admin/PostMainCategory` | `POST /{menuSerial}` |
| `updateMainCategory` | `/Admin/PutMainCategory` | `PUT /{id}` |
| `updateMainCategoryPhoto` | `/Admin/UpdatePhotoMainCategory` | `PUT /{id}` (data URL) |
| `deleteMainCategoryPhoto` | `/Admin/DeletePhotoMainCategory` | `DELETE /{id}` |
| `deleteMainCategory` | `/Admin/DeleteMainCategory` | `DELETE /{id}` |
| `allSubCategories` | `/Admin/GetAllSubCategory` | Paged sub-categories |
| `subCategoryById` | `/Admin/GetSubCategory` | `GET /{subId}` |
| `preparedForInsertSubCategory` | `/Admin/PreparedForInsertSubCategory` | Next id/rank |
| `createSubCategory` | `/Admin/PostSubCategory` | `POST /{menuSerial}` |
| `updateSubCategory` | `/Admin/PutSubCategory` | `PUT /{id}` |
| `updateSubCategoryPhoto` | `/Admin/UpdatePhotoSubCategory` | `PUT /{id}` (data URL) |
| `deleteSubCategoryPhoto` | `/Admin/DeletePhotoSubCategory` | `DELETE /{id}` |
| `deleteSubCategory` | `/Admin/DeleteSubCategory` | `DELETE /{id}` |
| `allProducts` | `/Admin/GetAllProducts` | Paged products |
| `productById` | `/Admin/GetProduct` | `GET /{id}` |
| `preparedForInsertProduct` | `/Admin/PreparedForInsertProduct` | Next id/rank |
| `createProduct` | `/Admin/AddMenuProduct` | `POST /{menuSerial}` |
| `updateProduct` | `/Admin/UpdateMenuProduct` | `PUT /{id}` |
| `addProductPrice` | `/Admin/AddMenuProductPrice` | `POST ?MenuProductId=` |
| `deleteProductPrice` | `/Admin/DeleteProductPrice` | `DELETE /{id}` |
| `updateProductPhoto` | `/Admin/UpdatePhotoProduct` | `PUT /{id}` (data URL) |
| `deleteProductPhoto` | `/Admin/DeletePhotoProduct` | `DELETE /{id}` |
| `deleteProduct` | `/Admin/DeleteProduct` | `DELETE /{id}` |

### Users, Orders, Complaints, System Images & Permissions
| Key | Endpoint | Notes |
|---|---|---|
| `allUsers` | `/Admin/GetUsers` | Paged & filterable users |
| `deleteUser` | `/Admin/DeleteUser` | `DELETE /{id}` |
| `userById` | `/Admin/GetUserById` | `GET /{id}` |
| `allOrders` | `/Admin/GetAllOrders` | Paged orders by `MenuId` or `UserId` |
| `complaints` | `/Admin/GetComplaintSupport` | Paged complaints |
| `complaintById` | `/SupportComplaints/GetSupportComplaint` | `GET /{id}` |
| `complaintImages` | `/Admin/GetSupportComplaintImages` | `GET ?ComplaintId=` |
| `complaintStatuses` | `/CommonData/FillComplaintStatusesDropdown` | Complaint statuses dropdown |
| `systemImages` | `/Admin/GetAllSystemImage` | `?searchModel=` |
| `addSystemImage` | `/Admin/AddCategoriesKeywords` | `POST` add system image |
| `importSystemImages` | `/Admin/ImportCategoriesImages` | `POST` multipart Excel import |
| `allPermissions` | `/UsersPermissions/GetAllPermission` | Super admin only |
| `userPermissions` | `/UsersPermissions` | `GET ?UserId=` (super admin only) |
| `setUserPermissions` | `/UsersPermissions/SetUserPermissionsMenuhat` | `POST` save permissions (super admin only) |

---

## 4. Delivery Companies & Drivers (`DELIVERY_API_ENDPOINTS`)

| Key | Endpoint | Notes |
|---|---|---|
| `login` | `/DeliveryCompany/login` | `POST ?IsDelivery=false\|true` |
| `sendRegisterOtp` | `/DeliveryCompany/SendGamilOtp` | `POST` step 1 email OTP |
| `validateRegisterOtp` | `/DeliveryCompany/ValidateGamilOtp` | `POST` step 2 validate OTP |
| `checkActivation` | `/DeliveryCompany/CheckActivation` | `GET ?gmail=` admin approval check |
| `registerCompany` | `/DeliveryCompany/Register` | `POST` step 3 register company |
| `orders` | `/DeliveryCompany/orders` | `GET` company orders; `PUT /{orderId}/assign-driver/{driverId}?deliveryService=` |
| `activeDrivers` | `/DeliveryCompany/drivers/active` | `GET` active drivers for assignment |
| `driverMyOrders` | `/DeliveryCompany/driver/my-orders` | `GET` signed-in driver's active orders |
| `completeOrder` | `/MenusOrders/Complete` | `POST /{orderId}` driver confirms delivery |
| `drivers` | `/DeliveryCompany/drivers` | `GET ?search=`, `POST`, `GET/PUT/DELETE /{id}` |
| `profile` | `/DeliveryCompany/profile` | `GET` / `PUT` delivery company profile |

---

## 5. External Services

- **OpenStreetMap Nominatim Reverse Geocoding** ([location.service.ts](src/app/core/services/location.service.ts)): `https://nominatim.openstreetmap.org/reverse?format=json&lat=...&lon=...&accept-language=ar&addressdetails=1`
