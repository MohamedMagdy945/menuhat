import { AdminMenuFilePayload } from './admin-menu-file-payload.model';

/** Request body for POST /Admin/AddAlbumImages/{id} (AddAlbumImagesDto). */
export interface AdminAddAlbumImagesRequest {
  images: AdminMenuFilePayload[];
}
