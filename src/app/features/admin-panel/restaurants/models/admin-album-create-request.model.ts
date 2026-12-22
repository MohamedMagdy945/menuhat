import { AdminMenuFilePayload } from './admin-menu-file-payload.model';

/** Request body for POST /Admin/AddAlbum/{menuId} (AlbumDto). */
export interface AdminAlbumCreateRequest {
  name: string | null;
  thumbnail: AdminMenuFilePayload;
  images: AdminMenuFilePayload[];
}
