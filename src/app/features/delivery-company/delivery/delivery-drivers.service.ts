import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { DELIVERY_API_ENDPOINTS } from '../../../core/constants/delivery-api.constants';
import { DeliveryApiResponse } from './models/delivery-api-response.model';
import { DeliveryDriver } from './models/delivery-driver.model';
import { DeliveryDriverCreateRequest } from './models/delivery-driver-create-request.model';
import { DeliveryDriverUpdateRequest } from './models/delivery-driver-update-request.model';

/** Drivers (المناديب) of the signed-in delivery company — /DeliveryCompany/drivers (company token). */
@Injectable({
  providedIn: 'root',
})
export class DeliveryDriversService {
  private readonly _http = inject(HttpClient);
  private readonly _url = DELIVERY_API_ENDPOINTS.drivers;

  getDrivers(search = ''): Observable<DeliveryDriver[]> {
    let params = new HttpParams();
    if (search.trim()) params = params.set('search', search.trim());
    return this._http
      .get<DeliveryApiResponse<DeliveryDriver[] | null>>(this._url, { params })
      .pipe(map((res) => (Array.isArray(res?.data) ? res.data.filter((d) => !d.isDeleted) : [])));
  }

  getDriver(id: number): Observable<DeliveryDriver | null> {
    return this._http
      .get<DeliveryApiResponse<DeliveryDriver | null>>(`${this._url}/${id}`)
      .pipe(map((res) => res?.data ?? null));
  }

  create(body: DeliveryDriverCreateRequest): Observable<DeliveryApiResponse<unknown>> {
    return this._http.post<DeliveryApiResponse<unknown>>(this._url, body);
  }

  update(id: number, body: DeliveryDriverUpdateRequest): Observable<DeliveryApiResponse<unknown>> {
    return this._http.put<DeliveryApiResponse<unknown>>(`${this._url}/${id}`, body);
  }

  delete(id: number): Observable<DeliveryApiResponse<unknown>> {
    return this._http.delete<DeliveryApiResponse<unknown>>(`${this._url}/${id}`);
  }
}
