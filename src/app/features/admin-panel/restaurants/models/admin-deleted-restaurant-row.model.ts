import { AdminDeletedMenu } from './admin-deleted-menu.model';

/** Display-ready row for the deleted restaurants list. */
export interface AdminDeletedRestaurantRow {
  menu: AdminDeletedMenu;
  logoUrl: string;
  coverUrl: string;
  hours: string;
  location: string;
  createdLabel: string;
}
