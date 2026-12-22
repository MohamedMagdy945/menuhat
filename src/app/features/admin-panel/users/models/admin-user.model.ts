/** One user from GET /Admin/GetUsers (`items`). */
export interface AdminUser {
  id: number;
  rowNo: number | null;
  /** 1 = restaurant owner, 2 = admin, 3 = customer (see USER_TYPES). */
  userTypeId: number | null;
  fullName: string | null;
  username: string | null;
  email: string | null;
  governmentId: number | null;
  government_Ar: string | null;
  government_En: string | null;
  cityId: number | null;
  city_Ar: string | null;
  city_En: string | null;
  address: string | null;
  addressId?: number | null;
  mobile: string | null;
  insertDate: string | null;
  photoURL: string | null;
  photoTitle: string | null;
  photoDiscription: string | null;
  isAdmin: boolean | null;
  defaultLang?: string | null;
  isInTop?: boolean | null;
  insertedUserId: number | null;
  lastModifiedUserId: number | null;
  lastModifiedDate: string | null;
  appId: number | null;
}
