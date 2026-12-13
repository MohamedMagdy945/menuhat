import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { RestaurantMenuProduct } from '../models/restaurant-menu-product.model';
import { RestaurantPopularProductsResponse } from '../models/restaurant-popular-products-response.model';
import { environment } from '../../../core/environments/environment';
import { RestaurantRatingResponse } from '../models/restaurant-rating-response.model';
import { AddEditRateRequest } from '../models/add-edit-rate-request.model';
import { RestaurantDetails } from '../models/restaurant-details.model';
import { USE_GLOBAL_LOADING } from '../../../core/loading/loading-context';

@Injectable({
  providedIn: 'root',
})
export class ResuaurantProfileService {
  private readonly _HttpClient = inject(HttpClient);

  GetRestaurantDetails(serial: string): Observable<RestaurantDetails> {
    return this._HttpClient.get<RestaurantDetails>(
      `${environment.apiUrl}/ClientsMenus/GetMenus/${serial}`,
      {
        params: { IsFromQRCode: false },
        context: new HttpContext().set(USE_GLOBAL_LOADING, true),
      },
    );
  }

  /** GET /ClientsMenus/GetMostPopularProducts?serial= — mapped to the menu-card product shape. */
  GetMostPopularProducts(serial: string): Observable<RestaurantMenuProduct[]> {
    return this._HttpClient
      .get<RestaurantPopularProductsResponse>(
        `${environment.apiUrl}/ClientsMenus/GetMostPopularProducts`,
        { params: { serial } },
      )
      .pipe(
        map((res) =>
          (res?.products ?? []).map((p): RestaurantMenuProduct => ({
            id: p.id,
            no: p.no,
            serial: p.serial,
            productName: p.productName,
            productName_En: null,
            menuCategoryId: p.menuCategoryId,
            menuSubCategoryId: p.menuSubCategoryId,
            price: p.price,
            oldPrice: p.oldPrice,
            photoURL: p.photoURL,
            description: p.description,
            description_En: null,
            isHidden: false,
            isOffer: p.isOffer,
            discountPercentage: p.discountPercentage,
            isFavorite: p.isFavorite,
            details: p.details ?? [],
            additions: p.additions ?? [],
          })),
        ),
      );
  }

  GetTopFiveRates(serial: string): Observable<RestaurantRatingResponse> {
    return this._HttpClient.get<RestaurantRatingResponse>(
      `${environment.apiUrl}/ClientsMenus/GetTopFiveRates/${serial}`,
    );
  }

  /** POST /EMRates/AddEditRate { id (0 = new), menuId, rate, comment } — add or edit a rating. */
  AddEditRate(payload: AddEditRateRequest): Observable<unknown> {
    return this._HttpClient.post(`${environment.apiUrl}/EMRates/AddEditRate`, payload, {
      context: new HttpContext().set(USE_GLOBAL_LOADING, true),
    });
  }
}
