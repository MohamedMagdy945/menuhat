/** Request body for PUT /Admin/UpdateUser/{id}. */
export interface AdminUpdateUserRequest {
  id: number;
  userTypeId: number;
  fullName: string;
  email: string;
  mobile: string;
  defaultLang: string;
  isInTop: boolean;
  governmentId: number;
  cityId: number;
  address: string;
}
