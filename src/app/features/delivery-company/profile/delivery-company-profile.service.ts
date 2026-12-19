import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { DELIVERY_API_ENDPOINTS } from '../../../core/constants/delivery-api.constants';
import { DeliveryApiResponse } from '../delivery/models/delivery-api-response.model';
import { DeliveryCompanyProfile } from './models/delivery-company-profile.model';
import { UpdateDeliveryCompanyProfileRequest } from './models/update-delivery-company-profile-request.model';

/** Profile of the signed-in delivery company (company token). */
@Injectable({
  providedIn: 'root',
})
export class DeliveryCompanyProfileService {
  private readonly _http = inject(HttpClient);

  getProfile(): Observable<DeliveryCompanyProfile | null> {
    return this._http
      .get<DeliveryApiResponse<DeliveryCompanyProfile | null>>(DELIVERY_API_ENDPOINTS.profile)
      .pipe(map((res) => res?.data ?? null));
  }

  /** PUT /DeliveryCompany/profile → `{ message, data }` (data: the updated profile, when sent). */
  updateProfile(
    body: UpdateDeliveryCompanyProfileRequest,
  ): Observable<DeliveryApiResponse<DeliveryCompanyProfile | null>> {
    return this._http.put<DeliveryApiResponse<DeliveryCompanyProfile | null>>(
      DELIVERY_API_ENDPOINTS.profile,
      body,
    );
  }
}
