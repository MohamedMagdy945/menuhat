import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { DASHBOARD_API_ENDPOINTS } from '../../../core/constants/dashboard-api.constants';
import { AdminAddAlbumImagesRequest } from '../../admin-panel/restaurants/models/admin-add-album-images-request.model';
import { AdminAlbumCreateRequest } from '../../admin-panel/restaurants/models/admin-album-create-request.model';
import { AdminAlbumUpdateRequest } from '../../admin-panel/restaurants/models/admin-album-update-request.model';
import { AdminDeleteAlbumImagesRequest } from '../../admin-panel/restaurants/models/admin-delete-album-images-request.model';
import { AdminDeleteAlbumsRequest } from '../../admin-panel/restaurants/models/admin-delete-albums-request.model';
import { RestaurantAlbumImagesResponse } from '../../restaurants/models/restaurant-album-images-response.model';
import { RestaurantAlbum } from '../../restaurants/models/restaurant-album.model';

/** Restaurant-owner photo albums (`/api/Albums/*` endpoints). */
@Injectable({
  providedIn: 'root',
})
export class OwnerAlbumsService {
  private readonly _http = inject(HttpClient);

  /** GET /Albums/menu/{menuId} → RestaurantAlbum[] (AlbumVM[]) */
  getAlbumsByMenu(menuId: number): Observable<RestaurantAlbum[]> {
    return this._http
      .get<RestaurantAlbum[] | null>(`${DASHBOARD_API_ENDPOINTS.albums}/${menuId}`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  /** GET /Albums/{albumId}/images?Page=&PageSize= → RestaurantAlbumImagesResponse */
  getAlbumImages(
    albumId: number,
    page: number,
    pageSize: number,
  ): Observable<RestaurantAlbumImagesResponse> {
    const params = new HttpParams().set('Page', page).set('PageSize', pageSize);
    return this._http
      .get<RestaurantAlbumImagesResponse | null>(
        `${DASHBOARD_API_ENDPOINTS.baseAlbums}/${albumId}/images`,
        { params },
      )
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

  /** POST /Albums → 204 */
  addAlbum(payload: AdminAlbumCreateRequest): Observable<void> {
    return this._http.post<void>(DASHBOARD_API_ENDPOINTS.baseAlbums, payload);
  }

  /** POST /Albums/{id}/images → 204 */
  addAlbumImages(albumId: number, payload: AdminAddAlbumImagesRequest): Observable<void> {
    return this._http.post<void>(
      `${DASHBOARD_API_ENDPOINTS.baseAlbums}/${albumId}/images`,
      payload,
    );
  }

  /** PUT /Albums/{id} → 204 */
  updateAlbum(albumId: number, payload: AdminAlbumUpdateRequest): Observable<void> {
    return this._http.put<void>(`${DASHBOARD_API_ENDPOINTS.baseAlbums}/${albumId}`, payload);
  }

  /** DELETE /Albums ← { ids } → 204 */
  deleteAlbums(ids: number[]): Observable<void> {
    const body: AdminDeleteAlbumsRequest = { ids };
    return this._http.delete<void>(DASHBOARD_API_ENDPOINTS.baseAlbums, { body });
  }

  /** DELETE /Albums/{albumId}/images ← { images } → 204 */
  deleteAlbumImages(albumId: number, images: string[]): Observable<void> {
    const body: AdminDeleteAlbumImagesRequest = { images };
    return this._http.delete<void>(`${DASHBOARD_API_ENDPOINTS.baseAlbums}/${albumId}/images`, {
      body,
    });
  }
}
