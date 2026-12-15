export interface LoginUserData {
  isAuthenticated: boolean;
  fullName: string;
  username: string;
  email: string;
  userTypeId: number;
  uId: number;
  id: number;
  cityId: number;
  governmentId: number;
  address?: string;
  cartMenuCount: number;
  token: string;
  defaultLang: string;
  businessOwner: any | null;
  isFreeTrail: boolean;
  isSubscriber: boolean;
  /** Admins only: true = super admin (manages the other admins' permissions). */
  isAdmin?: boolean;
  /** Owners: their restaurant (missing / 0 until it is created). */
  menuId?: number | null;
  menuSerial?: string | null;
}
