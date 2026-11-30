/** Display-ready restaurant owned by a user (user details page). */
export interface AdminUserMenuRow {
  menuId: number;
  name: string;
  serial: string;
  logoUrl: string;
  isOpen: boolean | null;
  isVisable: boolean | null;
  visitsCount: number;
}
