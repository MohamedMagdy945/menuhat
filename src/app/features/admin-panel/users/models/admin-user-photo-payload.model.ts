/** Photo payload attached to POST /Admin/AddUser. `base64String` must be a full data URL. */
export interface AdminUserPhotoPayload {
  base64String: string;
  photoTitle: string;
  photoDiscription: string;
}
