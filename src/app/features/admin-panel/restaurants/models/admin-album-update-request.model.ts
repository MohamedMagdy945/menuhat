import { AdminMenuFilePayload } from './admin-menu-file-payload.model';

/** Request body for PUT /Admin/UpdateAlbum/{id} (UpdateAlbumDto). */
export interface AdminAlbumUpdateRequest {
  name: string | null;
  thumbnail?: AdminMenuFilePayload | null;
}
