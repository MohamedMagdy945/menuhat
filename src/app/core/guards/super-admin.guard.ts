import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserDataService } from '../services/userData.service';

/** Admin pages for the super admin only (login `isAdmin: true`); other admins go to `/admin`. */
export const superAdminGuard: CanActivateFn = () =>
  inject(UserDataService).isSuperAdmin() || inject(Router).createUrlTree(['/admin']);
