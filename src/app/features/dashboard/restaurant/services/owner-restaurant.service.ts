import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { DASHBOARD_API_ENDPOINTS } from '../../../../core/constants/dashboard-api.constants';
import { DeliveryCompanyOption } from '../models/delivery-company-option.model';
import { OwnerRestaurant } from '../models/owner-restaurant.model';
import { OwnerRestaurantUpdateRequest } from '../models/owner-restaurant-update-request.model';

/** The owner's own restaurant: GET / PUT /ClientsMenus/{id} and the delivery company list. */
@Injectable({
  providedIn: 'root',
})
export class OwnerRestaurantService {
  private readonly _http = inject(HttpClient);

  /** GET /ClientsMenus/{id} */
  getRestaurant(id: number): Observable<OwnerRestaurant | null> {
    return this._http
      .get<any>(`${DASHBOARD_API_ENDPOINTS.clientsMenus}/${id}`)
      .pipe(map((res) => (res?.data ?? res ?? null) as OwnerRestaurant | null));
  }

  /** PUT /ClientsMenus/{id} */
  updateRestaurant(id: number, body: OwnerRestaurantUpdateRequest): Observable<unknown> {
    return this._http.put(`${DASHBOARD_API_ENDPOINTS.clientsMenus}/${id}`, body);
  }

  /** GET /CommonData/GetAllDeliveryCompanies */
  getDeliveryCompanies(): Observable<DeliveryCompanyOption[]> {
    return this._http.get<any>(DASHBOARD_API_ENDPOINTS.allDeliveryCompanies).pipe(
      map((res) => {
        const list = res?.data ?? res;
        return Array.isArray(list) ? (list as DeliveryCompanyOption[]) : [];
      }),
      catchError(() => of([])),
    );
  }
}
