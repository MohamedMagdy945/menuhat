import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { RestaurantAlbum } from '../models/restaurant-album.model';
import { RestaurantAlbumImagesResponse } from '../models/restaurant-album-images-response.model';
import { USER_API_ENDPOINTS } from '../../../core/constants/user-api.constants';

/** Public restaurant photo albums (Albums/* endpoints). */
@Injectable({
  providedIn: 'root',
})
export class RestaurantAlbumsService {
  private readonly _http = inject(HttpClient);

  /** GET /Albums/menu/{menuId} — the restaurant's albums (menuId = `main.id`). */
  getAlbums(menuId: number): Observable<RestaurantAlbum[]> {
    return this._http
      .get<RestaurantAlbum[] | null>(`${USER_API_ENDPOINTS.albums}/menu/${menuId}`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  /** GET /Albums/{albumId}/images?Page=&PageSize= */
  getAlbumImages(
    albumId: number,
    page: number,
    pageSize: number,
  ): Observable<RestaurantAlbumImagesResponse> {
    return this._http
      .get<RestaurantAlbumImagesResponse | null>(`${USER_API_ENDPOINTS.albums}/${albumId}/images`, {
        params: { Page: page, PageSize: pageSize },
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
}
