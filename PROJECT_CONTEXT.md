# PROJECT_CONTEXT.md — Menuhat Architecture Map

Reference map of the **Menuhat** frontend as it is implemented. Rules for changing it are in `AGENTS.md`.

---

## 1. Product

Menuhat is an Arabic (RTL) food-ordering web app with two audiences in one Angular app:

1. **Customers** — browse restaurants and meals, manage a cart, favorites, orders, notifications, profile and delivery location.
2. **Restaurant owners** — a back-office dashboard to build menus (categories → sub-categories → products), process orders, view reports and contact support.

---

## 2. Stack

| Concern | Choice |
|---|---|
| Framework | Angular 22 (`@angular/*` ^22.1), standalone components, **zoneless** (no `zone.js`) |
| Build | `@angular/build:application` (esbuild); dev server `@angular/build:dev-server` |
| Language | TypeScript ~6.0 (`strict` is **not** enabled; `noImplicitReturns`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature` are) |
| Styling | Tailwind CSS v4 via `@tailwindcss/postcss` (`.postcssrc.json`), tokens in `src/styles.css` `@theme` |
| Font / icons | Cairo (`@fontsource/cairo`), Material Symbols Sharp (`material-symbols`) |
| Carousels | Swiper Elements (`swiper`) |
| Reactivity | Angular signals + RxJS 7.8 (HTTP) |
| Other | `@angular/cdk` (BreakpointObserver in `ResponsiveService`), Prettier |
| Tests | **None configured** — no `test` target, no specs, Vitest not installed |

There is no SSR. Guards and `UserDataService` still check `isPlatformBrowser` before touching `localStorage`.

---

## 3. Bootstrap

- `src/main.ts` → `bootstrapApplication(App, appConfig)`.
- `src/app/app.config.ts`: `provideBrowserGlobalErrorListeners()`, `provideAppInitializer(() => UserDataService.loadUserData())`, `provideRouter(routes)`, `provideHttpClient(withInterceptors([authInterceptor, loadingInterceptor]))`.
- `App` (`app.ts`/`app.html`) renders `<router-outlet>`, the global `<app-loading>` overlay and `<app-toast-container>`.
- **Motion:** `provideRouter(routes, withViewTransitions({ skipInitialTransition: true, onViewTransitionCreated: onRouteViewTransition }))` — `core/animations/route-transition.ts` skips query-only navigations; the transition is a short viewport-only crossfade (no named page elements — capturing a whole long page delayed navigation). Shared motion is in `src/motion.css`; enter/leave uses native `animate.enter` / `animate.leave` (rules in AGENTS.md §1.2).

---

## 4. Directory layout

```
src/
├── styles.css                     Tailwind import, @theme tokens, global/autofill styles
├── motion.css                     motion system: motion-* classes, m-* keyframes, route view-transition styles, reduced motion
├── main.ts
└── app/
    ├── app.ts | app.html | app.config.ts | app.routes.ts
    ├── core/                      app-wide singletons
    │   ├── common-data/           CommonDateService – governments / cities / order-status… dropdown APIs
    │   ├── constants/             dashboard-api.constants.ts (DASHBOARD_API_ENDPOINTS), files.constants.ts (FILES_ORIGIN), app.constants.ts (APP_ID = 2), admin-api.constants.ts (ADMIN_API_ENDPOINTS)
    │   ├── environments/          environment.ts (apiUrl, filesUrl) – the only environment file
    │   ├── guards/                auth.guard.ts, loged.guard.ts, role.guard.ts
    │   ├── interceptors/          auth-interceptor.ts, loading.interceptor.ts
    │   ├── loading/               LoadingComponent, LoadingService, USE_GLOBAL_LOADING context token
    │   ├── models/                core-level models (one per file)
    │   └── services/              UserDataService, ToastService, DropdownStateService, ResponsiveService,
    │                              LocationService, MenuCategoriesService*, RestaurantMediaService*
    ├── layouts/
    │   ├── auth-layout/           minimal shell for auth pages
    │   ├── main-layout/           customer shell: desktop-navbar, mobile-navbar, footer
    │   ├── dashboard-layout/      owner shell: dashboard-sidebar, dashboard-header*; models/
    │   ├── admin-panel-layout/    platform-admin shell: admin-sidebar (same design as dashboard-sidebar)
    │   └── delivery-company-layout/ delivery companies shell: delivery-company-sidebar (reuses the admin-sidebar CSS)
    ├── shared/
    │   ├── components/            form-input, form-select, loading-button, location-selector,
    │   │                          toast-container, carousel, side-drawer, count-up*
    │   ├── directives/            sliding-indicator (appSlidingIndicator)
    │   ├── skeleton/              menu-item-, rating-, horizontal-card-skeleton*
    │   └── models/                cross-feature models (FormSelectOption, DateFilterType, ResponsiveItems/Cols, pagination/PageData)
    └── features/
        ├── auth/                  pages/ (login, register, send-otp, validate-otp, send-mobile-verification), services/, models/
        ├── home/                  landing page + sections, home cards, account-dropdown; restaurant sections (رائج الآن, الأكثر زيارة, الأقرب, الأعلى تقييماً, عرض حسب المدن) all come from one call — `services/home-top.service.ts` GET /EMHome/GetAllTop → { topTrends, topNearest, topVisits, topRates, topGovAndCity[{ id, name_Ar, name_En, details }] } (`models/home-top-response.model.ts`, `home-top-government.model.ts`; gov/city flattened), loaded once per session. The "عرض الكل" pages still page through the EMHomeApp endpoints in RestaurantsService
        ├── restaurants/           directory, restaurant details (categories, products, most ordered = restaurant-most-ordered component, GET /ClientsMenus/GetMostPopularProducts?serial=, gallery = GET /Albums/menu/{menuId} + /Albums/{albumId}/images?Page=&PageSize=, ratings, add-rating modal), services/
        ├── shared/                cross-feature customer components: components/add-to-cart-button (app-add-to-cart-button: round + button on every product card — home, menu-items, restaurant; adds single-price products directly, opens the sheet for sizes or additions), components/add-to-cart-sheet (app-add-to-cart-sheet: size picker + optional additions (multi-select, prices added) + quantity + total + add with toast), models/add-to-cart-product
        ├── menu-items/            product lists (most ordered) and product details page
        ├── cart/                  cart page, cart-dropdown, cart-item-card, order-checkout, CartService (POST /CartMenus/AddItemsToCart sends the WHOLE cart as [{ id (line id, 0 = new), productId, productPriceId, quantity, additions: [{ additionId, quantity }], serial }]; lines differ by product + size + additions; GET /CartMenus/GetCartsByUserId returns lines grouped by restaurant (result[].products[] with cartProductId, title = size, additions[{ additionId, additionName, quantity, price, total }]) and is flattened by flattenCart into CartMenuItem lines (id = cartProductId); helpers in cart/utils/cart-additions.ts; the cart drawer shows each line's size and additions), MenuOrdersService (POST /MenusOrders = whole cart, /MenusOrders/Order/{menuId} = one restaurant); CheckoutContactService (addresses GET /Profile/GetAddressByUserId, POST /UsersAddress, DELETE /Profile/DeleteAddress/{id}; verified phones GET /PhoneVerifications/GetAllNumbersForUser/{APP_ID}); address-picker bottom sheet, address-form (add/edit, PUT /Profile/PutAddress/{id}; also used by profile), add-phone-dialog (also used by profile)
        ├── favorites/             favorites page, favorite-dropdown, FavoritesService
        ├── search/                app-search-bar (navbar + mobile home) + result cards (search-restaurant-card, search-menu-item-card), utils/search-image-url
        ├── my-orders/             customer order history (MyOrdersService → GET /EMHome/GetMyOrders?SortField=id&SortDirection=desc&PageNumber&PageSize → { items, itemsCount, totalPages }, 10 per page with "عرض المزيد"; cancel (status 1 only) = confirm modal → POST /MenusOrders/UndoOrder/{serialOrder} (the order serial, not menuOrdersId), then the order is marked status 6 in place; status tabs filter the loaded pages, so per-status counts show only once every page is loaded; statuses = FillMenuOrderStatusDropdown ids 1–6), order-item-card, order-details sheet (from the list data), utils/ (status, date, image url)
        ├── subscriptions/         `/subscriptions` اشتراكاتي (desktop nav link; mobile bottom bar item, replaced المفضلة): SubscriptionsService — GET /EMHome/GetMyMenus?lat&lon (saved delivery location) → { result }, items = Restaurant with the id as `menuId`, POST /EMHome/Subscribe/{menuId} and /Unsubscribe/{menuId}; list resets when the token changes. Restaurant details page has the اشترك / مشترك toggle (menuId = main.id). Card items carry the menu id as `eMenuId` (EMHomeApp home sections — `emSponseredId` is the sponsor row, not the menu), `menuId` (GetMyMenus) or `id` (other lists): always resolve it with `restaurants/utils/restaurant-menu-id.ts` (`getRestaurantMenuId` / `isValidMenuId`); Subscribe/Unsubscribe refuse invalid ids (no request is sent) and the card toggle hides when there is no id
        ├── notifications/         notifications page + dropdown, NotificationsService
        ├── offers/                pages/offers
        ├── profile/               profile (info, verified phones, addresses via CheckoutContactService), password, ProfileService
        ├── admin-panel/           platform admin pages: dashboard/ (GET /Admin/GetDashboardStats, stat tiles), restaurants/ (GET /Admin/GetAllMenu: search, government/city filters via shared app-form-select, pagination; components/restaurant-card; uses the shared `app-confirm-modal` (`shared/components/confirm-modal`, replaces `confirm()` for restaurant and logo/PDF deletes); restaurant details = the restaurant page basic data tab: restaurant-form-fields with `[locked]` (disabled fieldset, no save bar) until the header edit icon unlocks it (the list edit button opens it unlocked via router state `edit: true`); `:id` (pathMatch full) redirects to `menu/:id/edit`; the list card click opens the page; delete → DELETE /Admin/SoftDeleteMenu/{id}; add and edit are separate pages with the same design: components/restaurant-create (`new`) and components/restaurant-edit (`:serial/edit`), both render components/restaurant-form-fields (media / branch data / GPS cards + save bar; owns lookups, cities and location helpers; form factory + helpers in restaurant-form.utils.ts, type in models/restaurant-form-group.model.ts): `new` → GET /Admin/PreparedForInsertMenu + POST /Admin/PostMenu (userId = owner without a menu; logo/PDF/cover in body; cover is create-only — no admin cover update endpoint; no map library, the location card is a GPS lat/lng panel + Google Maps link + browser geolocation), `:serial/edit` → GET /Admin/GetMenus/{serial} + GET /Admin/GetMenu/{id} → PUT /Admin/PutMenu/{id}, logo/PDF saved immediately via PUT UpdateLogoURLMenu / UpdatePdfURMenuL and DELETE DeleteLogoURLMenu / DeletePdfURLMenu; components/restaurant-media-field (drag & drop dropzone, `layout` tile|row); edit page tabs (البيانات الأساسية / الأقسام / الطلبات): the الأقسام tab renders components/restaurant-category-section (GetAllMainCategory?MenuId, category cards rendered inline, delete via confirm-modal; created only when the tab opens). Uploads must send full data URLs — raw base64 returns 200 but stores an empty path. GetMenu/GetMenus don't return `address`, so the list passes it in router state), categories now live inside restaurants/ (the old categories/ folder and the /admin/categories list page were removed): the edit page `restaurants/:serial/edit` is ONE page — restaurant-edit is the shell (header, tabs as router links, summary on the basic data tab only, provides restaurant-page.store.ts = serial/menuId/clientName/categoriesCount + `link(...)`) and its child routes render in a <router-outlet>: `categories` → components/restaurant-category-section (GetAllMainCategory?MenuId, cards rendered inline (no shared table component), delete DeleteMainCategory/{id}), `categories/new|:id/edit` → components/category-form (restaurant taken from the store; PreparedForInsertMainCategory + POST PostMainCategory/{serial}; GET GetMainCategory/{id} → PUT PutMainCategory/{id}; photo via UpdatePhotoMainCategory / DeletePhotoMainCategory, data URL required; name required — null → 500), `categories/:id/subcategories` → components/sub-categories (GetMainCategory + GetAllSubCategory?MenuCategoryId; delete DeleteSubCategory/{id}; cards open products), `categories/:id/subcategories/new|:subId/edit` → components/sub-category-form (serial taken from the main category's own menu via GetMenu — the backend does NOT validate menuCategoryId; GetSubCategory/PutSubCategory, photo via UpdatePhotoSubCategory / DeletePhotoSubCategory), `orders` → components/restaurant-orders-section (also used on the user details page with `[userId]`; data via orders/admin-orders.service.ts `AdminOrdersService.getOrders({ menuId | userId })` → GET /Admin/GetAllOrders?MenuId|UserId&SortDirection=desc, newest 200 loaded once; search / status chips (1 pending, 2 preparing, 3 prepared, 4 completed, 5 rejected, isCancel = cancelled) / date range / paging run client-side because the endpoint has no status/date filters; order types 1 delivery, 2 car, 3 takeaway, 4 dine-in; eye toggles an inline details row). Pages that only know a menu id link to `/admin/restaurants/menu/:menuId/edit/...`; restaurant-by-menu.guard.ts resolves the serial (GetMenu) and redirects. Service: restaurants/admin-categories.service.ts; models in restaurants/models), products/ (GET /Admin/GetAllProducts → `listWithDetails` mapped to `items`, newest first (`SortField=Id&SortDirection=desc`), `SearchValue` matches the Arabic product name only; scoped by `?subCategoryId=` > `?categoryId=` > `?menuId=` (sent as MenuSubCategoryId / MenuCategoryId / MenuId) with a breadcrumb loaded from GetSubCategory / GetMainCategory / GetMenu; components/product-table; delete → DELETE DeleteProduct/{id}; components/product-form = add & edit **pages**: `new` → restaurant picker → main category select (GetAllMainCategory?MenuId) → sub category select (GetAllSubCategory?MenuCategoryId), the scope query params preselect it; PreparedForInsertProduct + POST AddMenuProduct/{serial} with sizes in `details` and the photo as a data URL; `:id/edit` → GET GetProduct/{id} (`result` is an array of one, no restaurant info → GetSubCategory for the restaurant) → PUT UpdateMenuProduct/{id} (restaurant fixed, category can move inside it); sizes added/removed live via POST AddMenuProductPrice?MenuProductId= / DELETE DeleteProductPrice/{detailId}; photo via PUT UpdatePhotoProduct / DELETE DeletePhotoProduct; utils/admin-product-price), users/ (GET /Admin/GetUsers?SortField=id → { items, itemsCount, totalPages }; search, user-type chips (UserTypeId from USER_TYPES), paging, delete → DELETE /Admin/DeleteUser/{id} via confirm-modal; placeholder photo values such as "string" fall back to initials; rows open components/user-details = `users/:id` page → GET /Admin/GetUserById/{id} (response shape unverified — service unwraps `result`/`data`), GET /Admin/GetAllMenu?SortField=id&UserId for every user (`items`; section shows for owners and anyone who owns a restaurant, "لديه مطعم / لا يوجد مطعم" badge; links to restaurant details); identity + contact + account data in one card; the user orders list below is app-restaurant-orders-section [userId]; shared labels/helpers in admin-user-type.constants.ts), complaints/ (`/admin/complaints`, sidebar الشكاوي: GET /Admin/GetComplaintSupport?SortField=id&SortDirection=desc&PageNumber&PageSize&SearchValue&DateFrom&DateTo — search, date range, paging; table in the owner dashboard complaints design (dashboard/support/support-tracking); a row / "عرض التفاصيل" opens components/complaint-details = `complaints/:id` page (complaint passed in router state; opened directly → GET /SupportComplaints/GetSupportComplaint/{id}; images GET /Admin/GetSupportComplaintImages?ComplaintId=, full-size preview); row helper admin-complaint.utils.ts; status names from public GET /CommonData/FillComplaintStatusesDropdown (1 استلام, 2 قيد المعالجة, 3 تم الحل, 4 إغلاق, 5 رفض). Swagger has NO response schemas for these endpoints — AdminComplaintsService normalizes alternative field names; verify against a real response), orders/ (AdminOrdersService: GET /Admin/GetAllOrders by MenuId or UserId), permissions/ (`/admin/permissions`, sidebar الصلاحيات — **super admin only**: login `isAdmin: true` → `UserDataService.isSuperAdmin`; the sidebar item is hidden and `core/guards/super-admin.guard.ts` redirects other admins to `/admin`. Admin accounts = GET /Admin/GetUsers?UserTypeId=2 (one page of 100, searched client-side); sections = GET /UsersPermissions/GetAllPermission ({ id, caption }); a user's permissions = GET /UsersPermissions?UserId (perms also include other systems' menu ids — only the GetAllPermission sections are shown and saved); matrix open/read/insert/update/delete/print with row / column / all toggles → POST /UsersPermissions/SetUserPermissionsMenuhat { userId, perms }. Save response shape unverified (any 2xx = success). Not wired: SetUserAdminMenuhat, Company variants), system-images/ (`/admin/system-images`, sidebar صور النظام: image library products pick from by keyword — GET /Admin/GetAllSystemImage?searchModel= (no server paging, paged client-side, card grid), Excel import dialog → POST /Admin/ImportCategoriesImages multipart `file`; components/system-image-form = `system-images/new` → POST /Admin/AddCategoriesKeywords (SystemImageDTO: itemName_ar/en, itemCategory_ar/en, keywords_ar, keyWords_en, photoURL { base64String = full data URL }). The names AddSystemImage / GetAllCategoriesKeywords do NOT exist on the backend. No response schemas in Swagger — service normalizes), utils/ (file url, time)
        └── dashboard/             owner back-office, one folder per sub-feature:
            ├── dashboard/         overview (DashboardService – restaurant, stats, current orders, sidebar nav)
            ├── menus/             menu details, categories, sub-categories, products, add-item, system-images modal
            ├── orders/            order list/details, accept/reject modals, OrdersService (list = GET /MenusOrders/GetAllOrder{serial}: server paging, SearchValue, orderstatus from /CommonData/FillMenuOrderStatusDropdown, currentdate = today; serial from businessOwner or the first GetOrdersOfMenusByUId order). Details = GET /MenusOrders/GetOrderAndDetails/{id} (flat order + `details[]` lines: name, title = size, price/total, photoURL, `additions[]` shown as chips under each product; images via resolveImageUrl: /DefaultImages + /UploadedFiles from FILES_ORIGIN, URI-encoded). Ship ("تم الشحن", status 2 only, not takeaway, on the order card and details, shared confirm modal) = `OrdersService.shipOrder()` POST /MenusOrders/Deliver/{id} (no body) → status 3 "في الطريق". Takeaway (orderTypeId 3) at status 2 gets "مكتمل" instead = `OrdersService.completeOrder()` POST /MenusOrders/Complete/{id} (no body) → status 4. Sidebar الطلبات badge = GET /Dashboard `statistics.newOrders` (hidden at 0; the sidebar loads /Dashboard if missing; accept / reject / complete refresh it via `DashboardService.refreshDashboard()`). Statuses: 1 pending, 2 accepted/preparing, 3 prepared/on the way, 4 completed, 5 rejected, 6 cancelled. Accept = POST /MenusOrders/Receive/{id} with `DeliveryService` (own delivery cost) or `deliveryCompanyId`, chosen in the accept modal from the restaurant delivery method; RestaurantDeliveryService loads GET /EMHome/getAllDeliveryMthods + GET /ClientsMenus/{restaurantId} (id from /Dashboard `restaurant.id`; 1 own delivery, 2 company, 3 both → pick one)
            ├── most-ordered/      product stats
            ├── reports/           sales reports (OwnerReportsService)
            ├── support/           complaints form + tracking (SupportService; new complaint = POST /SupportComplaints { id, title, discription, phone, email, menuId, base64Images } — /Complaints does not exist)
            ├── subscriptions/     الاشتراكات (`/dashboard/subscriptions`): SubscriptionsService — GET /LicensePricing/GetServicePricing (plans; months 1/3/6/12 by licenseTypeId → per-month price + saving vs monthly, "الأوفر" badge), GET /LicensePricing/GetRequestInfo (`info` signal: free trial days left / pending request when statusId > 0 / active plan + dates), POST /LicensePricing/SubscriptionRequest { licenseTypeId, pricingId } after the shared confirm modal (blocked while a request is pending or subscribed). Sidebar always shows الاشتراكات to every owner (subscribers see their current plan on the page); badge "N يوم" only during the free trial (GetRequestInfo)
            └── restaurant/        create-restaurants (onboarding form, uses ClientsMenuService; POST /ClientsMenus now sends the required `deliverymthod` + `deliveryCompanyIds`); components/restaurant-delivery-fields (shared by create + edit: delivery method radios from getAllDeliveryMthods + company chips from /CommonData/GetAllDeliveryCompanies, two-way `[(methodId)]` / `[(companyIds)]`, `restaurantDeliveryValid()` = method 1 or ≥1 company); edit-restaurant (`/dashboard/menu/edit`, opened by "تعديل البيانات الأساسية" on menu details: GET/PUT /ClientsMenus/{id} via OwnerRestaurantService, restaurant id from DashboardService.resolveRestaurantId(), delivery method + linked companies from /CommonData/GetAllDeliveryCompanies, files sent as base64 only when replaced)
```

`*` = implemented but not referenced anywhere yet (kept as work in progress): `MenuCategoriesService`, `RestaurantMediaService`, `DashboardHeaderComponent`, `SideDrawerComponent`, `HorizontalCardSkeletonComponent`, `features/dashboard/menus/components/menu-details` (`MenuDetailsComponent`), `CreateProductPayload` / `RestaurantRequest` models.

Every feature keeps its types in `models/` — one `*.model.ts` per interface/type, no barrels (see `AGENTS.md` §3).

---

## 5. Routing (`src/app/app.routes.ts`)

All pages are lazy (`loadComponent`). Many legacy aliases redirect to the canonical paths (e.g. `sendOtp`, `send-email` → `send-otp`; `verify-otp` → `validate-otp`; `register-owner` → `register`; `menus` → `menu`). Unknown paths redirect to `''`.

### 5.1 `AuthLayoutComponent`
`/login`, `/send-otp`, `/validate-otp`, `/register`, `/send-mobile-verification`, `/create-restaurant`.

Sign-up flow: `send-otp?role=` (email) → `validate-otp?email&role` → `register?email&userTypeId&role` (stores session via `UserDataService`) → `send-mobile-verification?phone&role` → owner: `/create-restaurant`, customer: `/home`.
Login (user types in `core/constants/user-types.constants.ts`): platform admins (`userTypeId === 2`, assumed) go to `/admin`; owners (`userTypeId === 1` or `businessOwner`) go to `/dashboard` (or `/create-restaurant` when they have no restaurant yet); customers go to `/home`.

### 5.2 `MainLayoutComponent` (customer)
`/` and `/home`, `/cart`, `/favorites`, `/profile`, `/offers`, `/restaurants`, `/restaurants/:serial`, `/most-ordered` (menu-items list), `/trending`, `/most-visited`, `/top-rated`, `/nearest` and `/my-city` (restaurants list with route `data.filter`; my-city = GET /EMHomeApp/GetByGovAndCity?SortField=RowNo, sends lat/lon only when a delivery location is saved; nearest sends lat/lon from the saved delivery location, else the browser position), `/menu-items/:id` (`/menu-items` → `/most-ordered`), `/my-orders`, `/notifications`.

### 5.3 `DashboardLayoutComponent` (owner) — `canActivate: [authGuard, roleGuard('/dashboard')]`
`/dashboard`, `/dashboard/menu`, `/dashboard/menu/details[/:id]`, `/dashboard/menu/edit`, `/dashboard/subscriptions`, `/dashboard/menu/categories[/:id]`, `/dashboard/menu/subcategories[/:id]`, `/dashboard/menu/subcategories/:id/products`, `/dashboard/menu/products`, `/dashboard/menu/add-item`, `/dashboard/orders`, `/dashboard/orders/:id`, `/dashboard/most-ordered`, `/dashboard/reports`, `/dashboard/support`.

### 5.4 `AdminPanelLayoutComponent` (platform admin) — `canActivate: [authGuard, roleGuard('/admin')]`
`/admin`, `/admin/restaurants`, `/admin/restaurants/new`, `/admin/restaurants/:id` (details), `/admin/restaurants/:serial/edit`, `/admin/categories` (`?menuId=` filter), `/admin/categories/new` (`?menuId=` preselects the restaurant), `/admin/categories/:id/edit`, `/admin/categories/:id/subcategories` (+ `/new`, `/:subId/edit`), `/admin/products` (`?menuId=` / `?categoryId=` / `?subCategoryId=` scope), `/admin/products/new` (same params preselect), `/admin/products/:id/edit`, `/admin/users`, `/admin/permissions` (+ superAdminGuard), `/admin/complaints`, `/admin/complaints/:id`, `/admin/system-images`, `/admin/system-images/new`, `/admin/orders`, `/admin/reports`, `/admin/settings`. `/admin` renders `features/admin-panel/dashboard` (platform stats), `/admin/restaurants` renders `features/admin-panel/restaurants`, `/admin/users` renders `features/admin-panel/users`; the others still render `features/admin/admin-placeholder` (title from route `data.title`); replace each `loadComponent` as real pages are built. The layout owns the mobile-drawer signal and passes it to `AdminSidebarComponent` via `input`/`output`; nav items live in the sidebar and reuse `SidebarNavItem` from `dashboard-layout/models`.

**Delivery company** (`layouts/delivery-company-layout`, sidebar: company → الطلبات + المناديب + الملف الشخصي; driver → طلباتي only): `/delivery-company` → redirects by session kind (`deliveryHomeUrl` in `core/guards/delivery-kind.guard.ts`): driver → `/delivery-company/my-orders` = `features/delivery-company/my-orders/driver-my-orders.component` (`DriverOrdersService.getMyOrders()` GET /DeliveryCompany/driver/my-orders, same envelope/model as the company orders; card `components/driver-order-card`: pick-up restaurant, drop-off customer, map links when coordinates exist, tel links, delivery fee, no driver assignment; status pill "في الطريق", fee "غير محددة" when `deliveryService` is null; pressing a card (or its "تأكيد تسليم الطلب" bar) opens the shared `<app-confirm-modal>` → `DriverOrdersService.completeOrder()` POST /MenusOrders/Complete/{id} (no body; status 3 → 4) → toast + the order is removed from the list); company → `/delivery-company/orders` = `features/delivery-company/orders/delivery-company-orders.component` (count + refresh + cards grid) using `DeliveryCompanyOrdersService.getOrders()` GET /DeliveryCompany/orders → { message, data: { itemsCount, items } } (`models/delivery-company-order.model.ts`; driver = `nameAr` / `deliveymenofDeliveryCompany`). Card: `components/delivery-order-card` (serial, date, total, restaurant + address, customer + address, tel links, delivery fee, assigned driver). Assign / change driver: the page loads the active drivers once (`getActiveDrivers()` GET /DeliveryCompany/drivers/active; `data` accepted as an array or `{ items }` — response shape unverified) and passes them to every card as `FormSelectOption[]`; the card's "تعيين مندوب" (no driver) / "تعديل المندوب" (has a driver) button toggles an inline panel (delivery fee + `app-form-select` of drivers, preselecting the current one) → `assignDriver()` PUT /DeliveryCompany/orders/{orderId}/assign-driver/{driverId} (empty body) → toast + `driverAssigned` output (`models/delivery-driver-assignment.model.ts`), and the page patches that order locally (no reload). **Drivers (المناديب)** — `features/delivery-company/delivery/`: `DeliveryDriversService` (GET /DeliveryCompany/drivers?search=, GET/PUT/DELETE drivers/{id}, POST drivers; envelope `models/delivery-api-response.model.ts`; models `delivery-driver`, `delivery-driver-create-request` (password required, min 6), `delivery-driver-update-request` (newPassword null = keep), `delivery-driver-document(-key)`; `delivery-driver.utils.ts` holds DRIVER_DOCUMENTS (6 photo fields), date/initials/error helpers). Routes: `/delivery-company/delivery` (`components/delivery-driver-card` grid + debounced server search + `components/delete-driver-dialog`), `/delivery/new` + `/delivery/:id/edit` (`components/delivery-form`, reuses `AdminRestaurantMediaFieldComponent` for the 6 documents: new photo → data URL, untouched → its backend path, removed → null; 3 MB max), `/delivery/:id` (`components/delivery-details`: info grid, documents grid + full-size preview, edit/delete; reads router state `driver` first). Driver photos are `/DeliveryPhotos/...` paths served under filesUrl (`resolveAdminFileUrl`). The API returns the driver password — never shown. **Profile (الملف الشخصي)** — `/delivery-company/profile` = `features/delivery-company/profile/delivery-company-profile.component` (read-only: logo/initials, active + admin-approval badges, company data, tax number / commercial register) via `DeliveryCompanyProfileService.getProfile()` GET /DeliveryCompany/profile → { message, data } (`models/delivery-company-profile.model.ts`; `token` comes back empty and is never shown). No update endpoint wired yet. Guarded by `core/guards/delivery.guard.ts` (`deliveryGuard`: delivery session → allowed; no session → `/login-delivery-company`; other roles → their own layout). Sign-in: `/login-delivery-company` (auth layout, `features/auth/pages/login-delivery-company`, linked from the login page "دخول شركات التوصيل" card) with a شركة / مندوب toggle → `DeliveryAuthService` POST /DeliveryCompany/login?IsDelivery=false (company: id, nameAr/En, email, logoUrl, contactPhone, isActive, token; JWT role DeliveryCompany) or ?IsDelivery=true (driver: driverId, deliveryCompanyId, nameAr/En, phone, isActive, token; role DeliveryDriver), body { emailOrPhone, password }. Session: `UserDataService.setDeliverySession(session, token)` stores `core/models/delivery-session.model.ts` in localStorage `deliveryData` + the token in `usertoken` (so the interceptor sends it) and clears `userData`; `setUserData` / `clearUserData` clear it; `getRoleHomeUrl()` returns `/delivery-company` for it (roleGuard / roleRedirectGuard accept it). Both land on `/delivery-company`, which redirects by kind; `deliveryKindGuard('driver' | 'company')` keeps each kind on its own pages (driver: my-orders only; company: orders, delivery/**, profile). Registration step 1: "سجل كشركة توصيل" (company tab) → `/delivery-company-send-email-otp` (auth layout, `features/auth/pages/delivery-company-send-email-otp`) → `DeliveryAuthService.sendRegisterOtp` POST /DeliveryCompany/SendGamilOtp { email, appId: 0, isForRegister: true } → { message, data: true }; on success → step 2 `/delivery-company-validate-email-otp?email=` (`features/auth/pages/delivery-company-validate-email-otp`, 6 OTP boxes, 55s resend via SendGamilOtp) → `DeliveryAuthService.validateRegisterOtp` POST /DeliveryCompany/ValidateGamilOtp { email, otp, appId: 0 } (request model reuses `validate-otp-payload.model.ts`). On success → step 3 `/register-delivery-company?email=` (`features/auth/pages/register-delivery-company`): logo (data URL → `logoBase64`), nameAr*, nameEn, taxNumber, commercialRegister, baseWebsiteUrl, userName*, password* + confirm; the verified email comes from the query and is not editable → `DeliveryAuthService.registerCompany` POST /DeliveryCompany/Register (`delivery-company-register-request.model.ts`) → { message, data: string } → `/delivery-company-pending?email=&name=` (`features/auth/pages/delivery-company-pending`: company name/email + "في انتظار موافقة الإدارة" notice; "تحديث الحالة" and on load → `DeliveryAuthService.checkActivation` GET /DeliveryCompany/CheckActivation?gmail= → plain true/false; active → `/login-delivery-company`). A company signing in with `authorize !== true` (not yet approved by the admin) or `isActive === false` is also sent there and gets **no** delivery session, so it never reaches the `/delivery-company` sidebar layout. The waiting company is saved by `features/auth/services/delivery-pending.service.ts` (localStorage `deliveryPending` = `delivery-pending-registration.model.ts` { email, name }); `App.ngOnInit` calls `checkOnStartup()` → CheckActivation again on every website open (skipped while signed in): approved → clear + toast + `/login-delivery-company?email=` (email prefilled); still waiting → pending page; 404 → clear. The pending page falls back to the saved entry when the query is empty; its exit button and a successful company login clear it. Steps 2 and 3 redirect to step 1 when `email` is missing.

---

## 6. Cross-cutting services

| Service / piece | Location | Responsibility |
|---|---|---|
| `UserDataService` | `core/services/userData.service.ts` | Session owner. Signals `currentUser`, `token`, `isAuthenticated`; `loadUserData`, `setUserData`, `getUserData`, `getUserId`, `getUserFullName`, `getToken`, `clearUserData`. Persists `localStorage['usertoken']` and `['userData']`. |
| `authInterceptor` | `core/interceptors/auth-interceptor.ts` | Adds `Authorization: Bearer <usertoken>` (when present) and `Accept-Language: ar`. |
| `loadingInterceptor` + `LoadingService` | `core/interceptors/`, `core/loading/` | Counts requests flagged with `USE_GLOBAL_LOADING` and shows the global overlay. |
| `authGuard` / `logedGuard` | `core/guards/` | Token required (→ `/login`) / guests only (→ `/home`). Only `authGuard` is applied (dashboard, admin). |
| `roleGuard` / `roleRedirectGuard` | `core/guards/role.guard.ts` | Only the matching role may enter `/admin` / `/dashboard` (others → their own layout or `/home`) / on the main layout, sends a signed-in admin → `/admin`, owner → `/dashboard`. |
| `superAdminGuard` | `core/guards/super-admin.guard.ts` | `/admin/permissions` only for the super admin (login `isAdmin: true`); other admins → `/admin`. |
| `ToastService` | `core/services/toast.service.ts` | Signal list of toasts; `success`/`error`/`warning`/`info` (+ legacy `showToast`/`showAlert`), auto-dismiss. |
| `DropdownStateService` | `core/services/dropdown-state.service.ts` | Single `activeDropdown` signal; `open`/`toggle`/`close`/`closeAll`/`isOpen`; closes all on `NavigationEnd`. |
| `ResponsiveService` | `core/services/responsive.service.ts` | `isMobile` signal (CDK BreakpointObserver). |
| `LocationService` | `core/services/location.service.ts` | Customer location (geolocation + OpenStreetMap Nominatim reverse geocoding), persisted in `localStorage`; `currentLocation`, `displayAddress`, `displayShortAddress`, `hasLocation`, `getSmartLocation()`. |
| `CommonDateService` | `core/common-data/common-date.ts` | Lookup dropdowns (governments, cities, order status/types, fields, order conditions). |
| `DashboardService` | `features/dashboard/dashboard/dashboard.service.ts` | Owner dashboard data, restaurant info, current orders mapping, sidebar navigation model; used by most dashboard pages and the dashboard layout. |

Feature services (`CartService`, `MenuOrdersService`, `FavoritesService`, `MenuItemService`, `RestaurantsService`, `ResuaurantProfileService`, `ClientsMenuService`, `NotificationsService`, `ProfileService`, `OrdersService`, `RestaurantDeliveryService`, `OwnerRestaurantService`, `MenusService`, `MenuProductsService`, `MenuSubCategoriesService`, `AddMenuItemService`, `MostOrderedService`, `OwnerReportsService`, `SupportService`, `LoginService`, `RegisterService`, `PhoneVerificationService`) are `providedIn: 'root'` and keep their state in signals.

---

## 7. Shared UI components

| Component | Selector | Notes |
|---|---|---|
| `FormInputComponent` | `app-form-input` | ControlValueAccessor; label, icon slots, password toggle, Arabic error resolution (`customErrors`, `errorMessage`). Listens to `control.events` so OnPush errors update on submit. |
| `FormSelectComponent` | `app-form-select` | ControlValueAccessor select with `FormSelectOption[]`; same error/refresh behavior. |
| `SearchInputComponent` | `app-search-input` | Search field: `[(value)]`, `placeholder`, `loading` (spinner instead of the icon), clear button + Esc. Parent debounces. Used by the admin restaurants / categories / sub-categories lists. |
| `LoadingButtonComponent` | `app-loading-button` | Submit button with spinner (`loading`, `text`, `loadingText`, `disabled`). |
| `LocationSelectorComponent` | `app-location-selector` | Shows/refreshes the customer location via `LocationService`. |
| `ToastContainerComponent` | `app-toast-container` | Renders `ToastService.toasts()` (mounted once in `App`); toasts animate in/out with `animate.enter` / `animate.leave`. |
| `CountUpComponent` | `app-count-up` | Animated number for stat tiles / counters (`[value]` number or numeric string, `duration`); formats like the `number` pipe, reduced-motion aware, screen readers get the final value. Used by the admin + owner dashboards and the delivery orders count. |
| `SlidingIndicatorDirective` | `[appSlidingIndicator]` | Pill that slides to the `aria-selected` / `aria-pressed` child of a tab bar (value = pill classes). Used by the restaurant-edit tabs. |
| `CarouselComponent` | `app-carousel` / `app-horizontal-scroll` | Horizontal scroller with responsive column config (`ResponsiveItems`). |
| Skeletons | `app-menu-item-skeleton`, `app-rating-skeleton`, `app-order-card-skeleton` (my-orders) | Loading placeholders. |

Header dropdowns: `CartDropdownComponent`, `FavoriteDropdownComponent`, `NotificationDropdownComponent`, `AccountDropdownComponent` (all coordinated by `DropdownStateService`).

Search: `SearchBarComponent` (`features/search/components/search-bar`, `app-search-bar`, `variant` `desktop`/`mobile`) is used in the desktop navbar and the mobile home hero. A type menu switches between restaurants (`ClientsMenuService.searchRestaurants` → `GET /ClientsMenus`) and products (`MenuItemService.searchProducts` → `GET /MenuProducts`); both send `SearchValue`/`PageNumber`/`PageSize` and return `PageData<SearchResultItem>`. Input is debounced (350 ms); the results list loads the next page on scroll. Its type menu and results panel are `DropdownStateService` ids `search-type-<variant>` / `search-results-<variant>`.

---

## 8. Backend integration

- **Environment** (`core/environments/environment.ts`): `apiUrl = http://192.168.1.150:500/api`, `filesUrl = http://192.168.1.150:500/UploadedFiles` (production values `https://api.zahran4it.com/...` are kept commented out). Swagger: `http://192.168.1.150:500/swagger/index.html`.
- **Endpoints:** owner/dashboard endpoints in `DASHBOARD_API_ENDPOINTS`; customer/auth services compose `` `${environment.apiUrl}/…` `` internally.
- **Responses** are loosely typed; services typically unwrap `res.data ?? res.result ?? res` and map backend field names (`name`/`name_En`, `photoURL`, `menuMainCategoryName`, …) into the models.
- **Images:**
  ```ts
  if (!path) return fallback;                                   // e.g. '/images/default-meal.webp'
  if (path.startsWith('http')) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (clean.startsWith('/UploadedFiles') || clean.startsWith('/DefaultImages'))
    return `${FILES_ORIGIN}${clean}`;                           // file-server origin
  return `${environment.filesUrl}${clean}`;
  ```
  This resolver currently exists as small per-feature helpers (`getItemImageUrl` / `resolveImageUrl`) with minor variations; all derive hosts from `filesUrl` / `FILES_ORIGIN`, never `apiUrl`.
- **App id:** auth/verification payloads send `appId: 2`.

---

## 9. Conventions snapshot

Zoneless + `OnPush` everywhere; signals for async-rendered state; `input()`/`output()`; `inject()`; one model per `*.model.ts` file without barrels; no hover/active visual changes; toasts instead of `alert()`; session only via `UserDataService`. Full rules: `AGENTS.md`.

---

## 10. Known gaps

- No unit-test setup (no `test` target / specs / Vitest).
- Production build warns that the initial bundle (~713 kB) exceeds the 500 kB budget.
- TypeScript `strict` mode is off; many API responses are typed `any`.
- Image URL helpers are duplicated across features (behavior is consistent, code is not shared).
- Some older pages still use the native `confirm()`; new code uses the shared `ConfirmModalComponent` (`app-confirm-modal`).
- Placeholders not yet implemented: Google login (`LoginComponent.loginWithGoogle`), cancel order / view order details in `my-orders`.
- Backend (products): Swagger documents no response bodies, and PUT UpdateMenuProduct / AddMenuProductPrice / UpdatePhotoProduct were not exercised against the API yet. The edit page sends the current sizes (with their ids) in `details` and `photoURL: null` / `additions: null` on PUT; it re-fetches GetProduct after adding a size or uploading a photo instead of relying on the response.
- Backend: `PUT /Admin/PutMenu/{id}` ignores `address` (it is not saved); `GetMenu` / `GetMenus/{serial}` don't return it. The admin add page asks for the owner's numeric user id (no owner picker yet).
- `logedGuard` is defined but intentionally not applied (see `AGENTS.md` §5).
