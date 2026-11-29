/** Display-ready row of the admin users table. */
export interface AdminUserRow {
  id: number;
  name: string;
  username: string | null;
  initials: string;
  photoUrl: string;
  mobile: string | null;
  email: string | null;
  location: string | null;
  typeLabel: string;
  typeClass: string;
  insertDate: string | null;
}
