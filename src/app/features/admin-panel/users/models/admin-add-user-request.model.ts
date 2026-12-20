import { AdminUserPhotoPayload } from './admin-user-photo-payload.model';

/** Request body for POST /Admin/AddUser. */
export interface AdminAddUserRequest {
  id: number;
  userTypeId: number;
  fullName: string;
  email: string;
  mobile: string;
  password: string;
  defaultLang: string;
  isInTop: boolean;
  photo: AdminUserPhotoPayload | null;
  governmentId: number;
  cityId: number;
  address: string;
}
