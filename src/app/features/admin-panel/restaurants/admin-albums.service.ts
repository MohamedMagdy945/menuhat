import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../../core/constants/admin-api.constants';
import { RestaurantAlbum } from '../../restaurants/models/restaurant-album.model';
import { RestaurantAlbumImagesResponse } from '../../restaurants/models/restaurant-album-images-response.model';
import { AdminAddAlbumImagesRequest } from './models/admin-add-album-images-request.model';
import { AdminAlbumCreateRequest } from './models/admin-album-create-request.model';
import { AdminAlbumUpdateRequest } from './models/admin-album-update-request.model';
import { AdminDeleteAlbumImagesRequest } from './models/admin-delete-album-images-request.model';
import { AdminDeleteAlbumsRequest } from './models/admin-delete-albums-request.model';

/** Platform-admin restaurant photo albums (Admin/*Album* endpoints). */
@Injectable({
  providedIn: 'root',
})
export class AdminAlbumsService {
  private readonly _http = inject(HttpClient);

  /** GET /Admin/GetAlbumsByMenu/{menuId} → RestaurantAlbum[] (AlbumVM[]) */
  getAlbumsByMenu(menuId: number): Observable<RestaurantAlbum[]> {
    return this._http
      .get<RestaurantAlbum[] | null>(`${ADMIN_API_ENDPOINTS.albumsByMenu}/${menuId}`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  /** GET /Admin/GetAlbumImages/{albumId}?Page=&PageSize= → RestaurantAlbumImagesResponse */
  getAlbumImages(
    albumId: number,
    page: number,
    pageSize: number,
  ): Observable<RestaurantAlbumImagesResponse> {
    const params = new HttpParams().set('Page', page).set('PageSize', pageSize);
    return this._http
      .get<RestaurantAlbumImagesResponse | null>(`${ADMIN_API_ENDPOINTS.albumImages}/${albumId}`, {
        params,
      })
      .pipe(
        map((res) => ({
          pageNumber: res?.pageNumber ?? page,
          pageSize: res?.pageSize ?? pageSize,
          totalPages: res?.totalPages ?? 1,
          totalCount: res?.totalCount ?? 0,
          items: Array.isArray(res?.items) ? res.items : [],
        })),
      );
  }

  /** POST /Admin/AddAlbum/{menuId} → 204 */
  addAlbum(menuId: number, payload: AdminAlbumCreateRequest): Observable<void> {
    return this._http.post<void>(`${ADMIN_API_ENDPOINTS.addAlbum}/${menuId}`, payload);
  }

  /** POST /Admin/AddAlbumImages/{id} → 204 */
  addAlbumImages(albumId: number, payload: AdminAddAlbumImagesRequest): Observable<void> {
    return this._http.post<void>(`${ADMIN_API_ENDPOINTS.addAlbumImages}/${albumId}`, payload);
  }

  /** PUT /Admin/UpdateAlbum/{id} → 204 */
  updateAlbum(albumId: number, payload: AdminAlbumUpdateRequest): Observable<void> {
    return this._http.put<void>(`${ADMIN_API_ENDPOINTS.updateAlbum}/${albumId}`, payload);
  }

  /** DELETE /Admin/DeleteAlbums ← { ids } → 204 */
  deleteAlbums(ids: number[]): Observable<void> {
    const body: AdminDeleteAlbumsRequest = { ids };
    return this._http.delete<void>(ADMIN_API_ENDPOINTS.deleteAlbums, { body });
  }

  /** DELETE /Admin/DeleteAlbumImages/{albumId} ← { images } → 204 */
  deleteAlbumImages(albumId: number, images: string[]): Observable<void> {
    const body: AdminDeleteAlbumImagesRequest = { images };
    return this._http.delete<void>(`${ADMIN_API_ENDPOINTS.deleteAlbumImages}/${albumId}`, { body });
  }
}
