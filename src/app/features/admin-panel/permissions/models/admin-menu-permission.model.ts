/** A user's permissions on one section (backend MenuPermsDTO; null flags normalized to false). */
export interface AdminMenuPermission {
  menuId: number;
  caption: string;
  open: boolean;
  read: boolean;
  insert: boolean;
  update: boolean;
  delete: boolean;
  print: boolean;
}
