import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { deliveryHomeUrl, deliveryKindGuard } from './core/guards/delivery-kind.guard';
import { UserDataService } from './core/services/userData.service';
import { restaurantByMenuGuard } from './features/admin-panel/restaurants/restaurant-by-menu.guard';

import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';
import { DashboardLayoutComponent } from './layouts/dashboard-layout/dashboard-layout.component';
import { superAdminGuard } from './core/guards/super-admin.guard';
import { AdminPanelLayoutComponent } from './layouts/admin-panel-layout/admin-panel-layout.component';
import { DeliveryCompanyLayoutComponent } from './layouts/delivery-company-layout/delivery-company-layout.component';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard, roleRedirectGuard } from './core/guards/role.guard';
import { deliveryGuard } from './core/guards/delivery.guard';

/** Placeholder for admin sections until their real pages are built. */
const loadAdminPlaceholder = () =>
  import('./features/admin/admin-placeholder/admin-placeholder.component').then(
    (m) => m.AdminPlaceholderComponent,
  );

export const routes: Routes = [
  // =====================================================
  // Authentication Layout & Routes
  // =====================================================

  {
    // Delivery companies / drivers sign-in (DeliveryCompany/login).
    path: 'login-delivery-company',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/pages/login-delivery-company/login-delivery-company.component').then(
            (m) => m.LoginDeliveryCompanyComponent,
          ),
      },
    ],
  },
  {
    // Delivery company registration, step 1: email OTP (DeliveryCompany/SendGamilOtp).
    path: 'delivery-company-send-email-otp',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/pages/delivery-company-send-email-otp/delivery-company-send-email-otp.component').then(
            (m) => m.DeliveryCompanySendEmailOtpComponent,
          ),
      },
    ],
  },
  {
    // Delivery company registration, step 2: validate the email OTP (DeliveryCompany/ValidateGamilOtp).
    path: 'delivery-company-validate-email-otp',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/pages/delivery-company-validate-email-otp/delivery-company-validate-email-otp.component').then(
            (m) => m.DeliveryCompanyValidateEmailOtpComponent,
          ),
      },
    ],
  },
  {
    // Delivery company registration, step 3: company form (DeliveryCompany/Register).
    path: 'register-delivery-company',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/pages/register-delivery-company/register-delivery-company.component').then(
            (m) => m.RegisterDeliveryCompanyComponent,
          ),
      },
    ],
  },
  {
    // Delivery company waiting for admin approval (DeliveryCompany/CheckActivation).
    path: 'delivery-company-pending',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/pages/delivery-company-pending/delivery-company-pending.component').then(
            (m) => m.DeliveryCompanyPendingComponent,
          ),
      },
    ],
  },
  {
    path: 'login',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/pages/login/login.component').then(
            (m) => m.LoginComponent ?? m.Login,
          ),
      },
    ],
  },
  {
    // Forgotten password: Auth/SendOtp (isForRegister false) → Auth/forgetPassword.
    path: 'forget-password',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/pages/forget-password/forget-password.component').then(
            (m) => m.ForgetPasswordComponent,
          ),
      },
    ],
  },

  {
    path: 'send-otp',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/pages/send-otp/send-otp.component').then(
            (m) => m.SendOtpComponent ?? m.SendOtp,
          ),
      },
    ],
  },
  {
    path: 'sendOtp',
    redirectTo: 'send-otp',
    pathMatch: 'full',
  },
  {
    path: 'send-email',
    redirectTo: 'send-otp',
    pathMatch: 'full',
  },
  {
    path: 'sendEmail',
    redirectTo: 'send-otp',
    pathMatch: 'full',
  },

  {
    path: 'validate-otp',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/pages/validate-otp/validate-otp.component').then(
            (m) => m.ValidateOtpComponent ?? m.ValidateOtp,
          ),
      },
    ],
  },
  {
    path: 'ValidateOtp',
    redirectTo: 'validate-otp',
    pathMatch: 'full',
  },
  {
    path: 'verify-otp',
    redirectTo: 'validate-otp',
    pathMatch: 'full',
  },

  {
    path: 'register',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/pages/register/register.component').then(
            (m) => m.RegisterComponent,
          ),
      },
    ],
  },

  {
    path: 'send-mobile-verification',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/pages/send-mobile-verification/send-mobile-verification.component').then(
            (m) => m.SendMobileVerificationComponent,
          ),
      },
    ],
  },
  {
    path: 'verify-mobile',
    redirectTo: 'send-mobile-verification',
    pathMatch: 'full',
  },
  {
    path: 'mobile-verification',
    redirectTo: 'send-mobile-verification',
    pathMatch: 'full',
  },

  {
    path: 'create-restaurant',
    loadComponent: () =>
      import('./features/dashboard/restaurant/create-restaurants/create-restaurant.component').then(
        (m) => m.CreateRestaurantComponent ?? m.CreateRestaurant,
      ),
  },
  {
    path: 'create-client',
    redirectTo: 'create-restaurant',
    pathMatch: 'full',
  },
  {
    path: 'dashboard/restaurant/create-restaurant',
    redirectTo: 'create-restaurant',
    pathMatch: 'full',
  },
  {
    path: 'dashboard/create-restaurant',
    redirectTo: 'create-restaurant',
    pathMatch: 'full',
  },

  {
    path: 'register/owner',
    redirectTo: 'register',
    pathMatch: 'full',
  },

  {
    path: 'register/customer',
    redirectTo: 'register',
    pathMatch: 'full',
  },

  {
    path: 'register-owner',
    redirectTo: 'register',
    pathMatch: 'full',
  },

  {
    path: 'register-customer',
    redirectTo: 'register',
    pathMatch: 'full',
  },

  {
    path: 'auth',
    redirectTo: 'login',
    pathMatch: 'full',
  },

  // =====================================================
  // Main Application
  // =====================================================

  {
    path: '',
    component: MainLayoutComponent,
    // Child guard too: leaving a public restaurant page (open to every role) re-checks the role.
    canActivate: [roleRedirectGuard],
    canActivateChild: [roleRedirectGuard],

    children: [
      // =================================================
      // Home
      // =================================================

      {
        path: '',
        loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
      },

      {
        path: 'home',
        loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
      },

      // =================================================
      // User
      // =================================================

      {
        path: 'profile',
        loadComponent: () =>
          import('./features/profile/profile.component').then((m) => m.ProfileComponent),
      },

      {
        path: 'offers',
        loadComponent: () => import('./features/offers/pages/offers/offers').then((m) => m.Offers),
      },

      // =================================================
      // Restaurants
      // =================================================

      {
        path: 'restaurants',
        children: [
          // /restaurants
          {
            path: '',
            loadComponent: () =>
              import('./features/restaurants/restaurants.component').then(
                (m) => m.RestaurantsComponent,
              ),
          },

          // /restaurants/:serial
          {
            path: ':serial',
            loadComponent: () =>
              import('./features/restaurants/components/restaurant-details/restaurant-details.component').then(
                (m) => m.RestaurantDetailsComponent,
              ),
          },
        ],
      },

      // =================================================
      // Restaurant Categories / Sections
      // =================================================

      {
        path: 'most-ordered',
        loadComponent: () =>
          import('./features/menu-items/menu-items.component').then((m) => m.MealsComponent),
      },

      {
        path: 'most-visited',
        loadComponent: () =>
          import('./features/restaurants/restaurants.component').then(
            (m) => m.RestaurantsComponent,
          ),
        data: {
          filter: 'most-visited',
        },
      },

      {
        path: 'top-rated',
        loadComponent: () =>
          import('./features/restaurants/restaurants.component').then(
            (m) => m.RestaurantsComponent,
          ),
        data: {
          filter: 'top-rated',
        },
      },

      {
        path: 'my-city',
        loadComponent: () =>
          import('./features/restaurants/restaurants.component').then(
            (m) => m.RestaurantsComponent,
          ),
        data: {
          filter: 'my-city',
        },
      },

      {
        path: 'nearest',
        loadComponent: () =>
          import('./features/restaurants/restaurants.component').then(
            (m) => m.RestaurantsComponent,
          ),
        data: {
          filter: 'nearest',
        },
      },

      {
        path: 'trending',
        loadComponent: () =>
          import('./features/restaurants/restaurants.component').then(
            (m) => m.RestaurantsComponent,
          ),
        data: {
          filter: 'trending',
        },
      },

      // =================================================
      // Menu Items
      // =================================================

      {
        path: 'menu-items',
        children: [
          // /menu-items -> redirect to /most-ordered
          {
            path: '',
            redirectTo: '/most-ordered',
            pathMatch: 'full',
          },

          // /menu-items/:id
          {
            path: ':id',
            loadComponent: () =>
              import('./features/menu-items/components/menu-item-details/menu-item-details.component').then(
                (m) => m.MenuItemDetailsComponent,
              ),
          },
        ],
      },

      // =================================================
      // Orders
      // =================================================

      {
        path: 'my-orders',
        loadComponent: () =>
          import('./features/my-orders/my-orders.component').then((m) => m.MyOrdersComponent),
      },

      // Restaurant subscriptions (اشتراكاتي)
      {
        path: 'subscriptions',
        data: { title: 'اشتراكاتي' },
        loadComponent: () =>
          import('./features/subscriptions/subscriptions.component').then(
            (m) => m.CustomerSubscriptionsComponent,
          ),
      },
    ],
  },

  // =====================================================
  // Admin / Restaurant Dashboard Layout
  // =====================================================

  {
    path: 'dashboard',
    component: DashboardLayoutComponent,
    canActivate: [authGuard, roleGuard('/dashboard')],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/dashboard/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent,
          ),
      },
      {
        path: 'menu',
        loadComponent: () =>
          import('./features/dashboard/menus/menus.component').then((m) => m.MenusComponent),
      },
      {
        path: 'menu/details',
        loadComponent: () =>
          import('./features/dashboard/menus/components/menu-details-page/menu-details-page.component').then(
            (m) => m.MenuDetailsPageComponent,
          ),
      },
      {
        path: 'menu/details/:id',
        loadComponent: () =>
          import('./features/dashboard/menus/components/menu-details-page/menu-details-page.component').then(
            (m) => m.MenuDetailsPageComponent,
          ),
      },
      {
        path: 'menu/edit',
        loadComponent: () =>
          import('./features/dashboard/restaurant/edit-restaurant/edit-restaurant.component').then(
            (m) => m.EditRestaurantComponent,
          ),
      },
      {
        path: 'albums',
        loadComponent: () =>
          import('./features/dashboard/albums/owner-albums.component').then(
            (m) => m.OwnerAlbumsComponent,
          ),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/dashboard/profile/owner-profile.component').then(
            (m) => m.OwnerProfileComponent,
          ),
      },
      {
        path: 'menu/categories',
        loadComponent: () =>
          import('./features/dashboard/menus/components/menu-categories-page/menu-categories-page.component').then(
            (m) => m.MenuCategoriesPageComponent,
          ),
      },
      {
        path: 'menu/categories/:id',
        loadComponent: () =>
          import('./features/dashboard/menus/components/menu-categories-page/menu-categories-page.component').then(
            (m) => m.MenuCategoriesPageComponent,
          ),
      },
      {
        path: 'menu/subcategories',
        loadComponent: () =>
          import('./features/dashboard/menus/components/menu-sub-categories-page/menu-sub-categories-page.component').then(
            (m) => m.MenuSubCategoriesPageComponent,
          ),
      },
      {
        path: 'menu/subcategories/:id',
        loadComponent: () =>
          import('./features/dashboard/menus/components/menu-sub-categories-page/menu-sub-categories-page.component').then(
            (m) => m.MenuSubCategoriesPageComponent,
          ),
      },
      {
        path: 'menu/subcategories/:id/products',
        loadComponent: () =>
          import('./features/dashboard/menus/components/menu-products-page/menu-products-page.component').then(
            (m) => m.MenuProductsPageComponent,
          ),
      },
      {
        path: 'menu/products',
        loadComponent: () =>
          import('./features/dashboard/menus/components/menu-products-page/menu-products-page.component').then(
            (m) => m.MenuProductsPageComponent,
          ),
      },
      {
        path: 'menu/sub-categories',
        redirectTo: 'menu/subcategories',
        pathMatch: 'full',
      },
      {
        path: 'menu/add-item',
        loadComponent: () =>
          import('./features/dashboard/menus/components/add-menu-item/add-menu-item.component').then(
            (m) => m.AddMenuItemComponent,
          ),
      },
      {
        path: 'menus',
        redirectTo: 'menu',
        pathMatch: 'full',
      },
      {
        path: 'add-item',
        redirectTo: 'menu/add-item',
        pathMatch: 'full',
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./features/dashboard/orders/orders.component').then((m) => m.OrdersComponent),
      },
      {
        path: 'orders/:id',
        loadComponent: () =>
          import('./features/dashboard/orders/orders.component').then((m) => m.OrdersComponent),
      },
      {
        path: 'most-ordered',
        loadComponent: () =>
          import('./features/dashboard/most-ordered/most-ordered.component').then(
            (m) => m.MostOrderedComponent,
          ),
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./features/dashboard/reports/reports.component').then((m) => m.ReportsComponent),
      },
      {
        path: 'support',
        loadComponent: () =>
          import('./features/dashboard/support/support.component').then((m) => m.SupportComponent),
      },
      {
        path: 'subscriptions',
        loadComponent: () =>
          import('./features/dashboard/subscriptions/subscriptions.component').then(
            (m) => m.SubscriptionsComponent,
          ),
      },
      {
        path: 'technical-support',
        redirectTo: 'support',
        pathMatch: 'full',
      },
    ],
  },

  // =====================================================
  // Admin Panel Layout (platform administration)
  // =====================================================

  {
    path: 'admin',
    component: AdminPanelLayoutComponent,
    canActivate: [authGuard, roleGuard('/admin')],
    children: [
      {
        path: '',
        data: { title: 'الرئيسية' },
        loadComponent: () =>
          import('./features/admin-panel/dashboard/admin-dashboard.component').then(
            (m) => m.AdminDashboardComponent,
          ),
      },
      {
        path: 'restaurants',
        data: { title: 'المطاعم' },
        loadComponent: () =>
          import('./features/admin-panel/restaurants/admin-restaurants.component').then(
            (m) => m.AdminRestaurantsComponent,
          ),
      },
      {
        path: 'restaurants/new',
        data: { title: 'إضافة مطعم' },
        loadComponent: () =>
          import('./features/admin-panel/restaurants/components/restaurant-create/restaurant-create.component').then(
            (m) => m.RestaurantCreateComponent,
          ),
      },
      {
        path: 'restaurants/deleted',
        data: { title: 'إعادة مطعم' },
        loadComponent: () =>
          import('./features/admin-panel/restaurants/components/deleted-restaurants/deleted-restaurants.component').then(
            (m) => m.AdminDeletedRestaurantsComponent,
          ),
      },
      {
        // Old details URL (menu id) → the restaurant page, whose basic data tab shows the details.
        // pathMatch 'full': as a prefix it would also swallow `restaurants/:serial/edit`.
        path: 'restaurants/:id',
        pathMatch: 'full',
        redirectTo: 'restaurants/menu/:id/edit',
      },
      {
        // Menu id → serial redirect into the restaurant page (used by products).
        path: 'restaurants/menu/:menuId/edit',
        canActivate: [restaurantByMenuGuard],
        children: [{ path: '**', children: [] }],
      },
      {
        path: 'restaurants/:serial/edit',
        data: { title: 'تعديل المطعم' },
        loadComponent: () =>
          import('./features/admin-panel/restaurants/components/restaurant-edit/restaurant-edit.component').then(
            (m) => m.RestaurantEditComponent,
          ),
        // One page: the edit shell keeps the restaurant header + tabs; these render in its outlet.
        children: [
          { path: '', children: [] },
          {
            path: 'categories',
            data: { title: 'أقسام المطعم' },
            loadComponent: () =>
              import('./features/admin-panel/restaurants/components/restaurant-category-section/restaurant-category-section.component').then(
                (m) => m.RestaurantCategorySectionComponent,
              ),
          },
          {
            path: 'categories/new',
            data: { title: 'إضافة قسم' },
            loadComponent: () =>
              import('./features/admin-panel/restaurants/components/category-form/category-form.component').then(
                (m) => m.AdminCategoryFormComponent,
              ),
          },
          {
            path: 'categories/:id/edit',
            data: { title: 'تعديل القسم' },
            loadComponent: () =>
              import('./features/admin-panel/restaurants/components/category-form/category-form.component').then(
                (m) => m.AdminCategoryFormComponent,
              ),
          },
          {
            path: 'categories/:id/subcategories',
            data: { title: 'الأقسام الفرعية' },
            loadComponent: () =>
              import('./features/admin-panel/restaurants/components/sub-categories/sub-categories.component').then(
                (m) => m.AdminSubCategoriesComponent,
              ),
          },
          {
            path: 'categories/:id/subcategories/new',
            data: { title: 'إضافة قسم فرعي' },
            loadComponent: () =>
              import('./features/admin-panel/restaurants/components/sub-category-form/sub-category-form.component').then(
                (m) => m.AdminSubCategoryFormComponent,
              ),
          },
          {
            path: 'categories/:id/subcategories/:subId/edit',
            data: { title: 'تعديل قسم فرعي' },
            loadComponent: () =>
              import('./features/admin-panel/restaurants/components/sub-category-form/sub-category-form.component').then(
                (m) => m.AdminSubCategoryFormComponent,
              ),
          },
          {
            path: 'albums',
            data: { title: 'ألبومات المطعم' },
            loadComponent: () =>
              import('./features/admin-panel/restaurants/components/restaurant-albums-section/restaurant-albums-section.component').then(
                (m) => m.RestaurantAlbumsSectionComponent,
              ),
          },
          {
            path: 'orders',
            data: { title: 'طلبات المطعم' },
            loadComponent: () =>
              import('./features/admin-panel/restaurants/components/restaurant-orders-section/restaurant-orders-section.component').then(
                (m) => m.RestaurantOrdersSectionComponent,
              ),
          },
        ],
      },
      {
        path: 'products',
        data: { title: 'المنتجات' },
        loadComponent: () =>
          import('./features/admin-panel/products/admin-products.component').then(
            (m) => m.AdminProductsComponent,
          ),
      },
      {
        path: 'products/new',
        data: { title: 'إضافة منتج' },
        loadComponent: () =>
          import('./features/admin-panel/products/components/product-form/product-form.component').then(
            (m) => m.AdminProductFormComponent,
          ),
      },
      {
        path: 'products/:id/edit',
        data: { title: 'تعديل المنتج' },
        loadComponent: () =>
          import('./features/admin-panel/products/components/product-form/product-form.component').then(
            (m) => m.AdminProductFormComponent,
          ),
      },
      {
        path: 'users',
        data: { title: 'المستخدمين' },
        loadComponent: () =>
          import('./features/admin-panel/users/admin-users.component').then(
            (m) => m.AdminUsersComponent,
          ),
      },
      {
        path: 'users/new',
        data: { title: 'إضافة مستخدم' },
        loadComponent: () =>
          import('./features/admin-panel/users/components/user-create/user-create.component').then(
            (m) => m.AdminUserCreateComponent,
          ),
      },
      {
        path: 'users/:id/edit',
        data: { title: 'تعديل المستخدم' },
        loadComponent: () =>
          import('./features/admin-panel/users/components/user-edit/user-edit.component').then(
            (m) => m.AdminUserEditComponent,
          ),
      },
      {
        path: 'users/:id',
        data: { title: 'تفاصيل المستخدم' },
        loadComponent: () =>
          import('./features/admin-panel/users/components/user-details/user-details.component').then(
            (m) => m.AdminUserDetailsComponent,
          ),
      },
      {
        path: 'delivery-companies',
        data: { title: 'شركات التوصيل' },
        loadComponent: () =>
          import('./features/admin-panel/delivery-companies/admin-delivery-companies.component').then(
            (m) => m.AdminDeliveryCompaniesComponent,
          ),
      },
      {
        path: 'delivery-companies/:id',
        data: { title: 'تفاصيل شركة التوصيل' },
        loadComponent: () =>
          import('./features/admin-panel/delivery-companies/components/delivery-company-details/delivery-company-details.component').then(
            (m) => m.AdminDeliveryCompanyDetailsComponent,
          ),
      },
      {
        path: 'permissions',
        data: { title: 'الصلاحيات' },
        // Super admin only (login `isAdmin: true`).
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/admin-panel/permissions/admin-permissions.component').then(
            (m) => m.AdminPermissionsComponent,
          ),
      },
      {
        path: 'complaints',
        data: { title: 'الشكاوي' },
        loadComponent: () =>
          import('./features/admin-panel/complaints/admin-complaints.component').then(
            (m) => m.AdminComplaintsComponent,
          ),
      },
      {
        path: 'complaints/:id',
        data: { title: 'تفاصيل الشكوى' },
        loadComponent: () =>
          import('./features/admin-panel/complaints/components/complaint-details/complaint-details.component').then(
            (m) => m.AdminComplaintDetailsComponent,
          ),
      },
      {
        path: 'system-images',
        data: { title: 'صور النظام' },
        loadComponent: () =>
          import('./features/admin-panel/system-images/admin-system-images.component').then(
            (m) => m.AdminSystemImagesComponent,
          ),
      },
      {
        path: 'system-images/new',
        data: { title: 'إضافة صورة للنظام' },
        loadComponent: () =>
          import('./features/admin-panel/system-images/components/system-image-form/system-image-form.component').then(
            (m) => m.AdminSystemImageFormComponent,
          ),
      },
      { path: 'orders', data: { title: 'الطلبات' }, loadComponent: loadAdminPlaceholder },
      { path: 'reports', data: { title: 'التقارير' }, loadComponent: loadAdminPlaceholder },
      { path: 'settings', data: { title: 'الإعدادات' }, loadComponent: loadAdminPlaceholder },
    ],
  },

  // =====================================================
  // Delivery companies (layouts/delivery-company-layout)
  // Needs a delivery company / driver session (login-delivery-company → UserDataService.setDeliverySession).
  // =====================================================
  {
    path: 'delivery-company',
    component: DeliveryCompanyLayoutComponent,
    canActivate: [deliveryGuard],
    children: [
      // A driver only has طلباتي (my-orders); a company has orders, drivers and profile.
      {
        path: '',
        pathMatch: 'full',
        redirectTo: () => deliveryHomeUrl(inject(UserDataService).deliverySession()?.kind),
      },
      {
        path: 'my-orders',
        data: { title: 'طلباتي' },
        canActivate: [deliveryKindGuard('driver')],
        loadComponent: () =>
          import('./features/delivery-company/my-orders/driver-my-orders.component').then(
            (m) => m.DriverMyOrdersComponent,
          ),
      },
      {
        path: 'orders',
        data: { title: 'الطلبات' },
        canActivate: [deliveryKindGuard('company')],
        loadComponent: () =>
          import('./features/delivery-company/orders/delivery-company-orders.component').then(
            (m) => m.DeliveryCompanyOrdersComponent,
          ),
      },
      {
        path: 'delivery',
        data: { title: 'المناديب' },
        canActivate: [deliveryKindGuard('company')],
        loadComponent: () =>
          import('./features/delivery-company/delivery/delivery-drivers.component').then(
            (m) => m.DeliveryDriversComponent,
          ),
      },
      {
        path: 'delivery/new',
        data: { title: 'إضافة مندوب' },
        canActivate: [deliveryKindGuard('company')],
        loadComponent: () =>
          import('./features/delivery-company/delivery/components/delivery-form/delivery-form.component').then(
            (m) => m.DeliveryFormComponent,
          ),
      },
      {
        path: 'delivery/:id',
        data: { title: 'تفاصيل المندوب' },
        canActivate: [deliveryKindGuard('company')],
        loadComponent: () =>
          import('./features/delivery-company/delivery/components/delivery-details/delivery-details.component').then(
            (m) => m.DeliveryDetailsComponent,
          ),
      },
      {
        path: 'delivery/:id/edit',
        data: { title: 'تعديل المندوب' },
        canActivate: [deliveryKindGuard('company')],
        loadComponent: () =>
          import('./features/delivery-company/delivery/components/delivery-form/delivery-form.component').then(
            (m) => m.DeliveryFormComponent,
          ),
      },
      {
        // Shared with /dashboard/subscriptions; the data switches it to the delivery endpoints.
        path: 'subscriptions',
        data: { title: 'الاشتراكات', subscriptionAudience: 'delivery' },
        canActivate: [deliveryKindGuard('company')],
        loadComponent: () =>
          import('./features/dashboard/subscriptions/subscriptions.component').then(
            (m) => m.SubscriptionsComponent,
          ),
      },
      {
        path: 'profile',
        data: { title: 'الملف الشخصي' },
        canActivate: [deliveryKindGuard('company')],
        loadComponent: () =>
          import('./features/delivery-company/profile/delivery-company-profile.component').then(
            (m) => m.DeliveryCompanyProfileComponent,
          ),
      },
    ],
  },

  // =====================================================
  // Unknown Routes
  // =====================================================

  {
    path: '**',
    redirectTo: '',
  },
];
