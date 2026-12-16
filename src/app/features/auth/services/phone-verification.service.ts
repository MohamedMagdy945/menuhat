import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { RecievePhoneVerificationPayload } from '../models/recieve-phone-verification-payload.model';
import { CheckPhoneVerifiedPayload } from '../models/check-phone-verified-payload.model';
import { USER_API_ENDPOINTS } from '../../../core/constants/user-api.constants';
@Injectable({
  providedIn: 'root'
})
export class PhoneVerificationService {
  private readonly _http = inject(HttpClient);

  recievePhoneVerification(phone: string, appId: number = 2): Observable<any> {
    const payload: RecievePhoneVerificationPayload = {
      appId,
      phone
    };
    return this._http.post(USER_API_ENDPOINTS.receivePhoneVerification, payload);
  }

  /** GET /PhoneVerifications/GetAllNumbersForUser/{appId} → `{ result: string[] }` (verified numbers). */
  getVerifiedNumbers(appId: number = 2): Observable<string[]> {
    return this._http
      .get<{ result?: string[] | null }>(
        `${USER_API_ENDPOINTS.phoneNumbersForUser}/${appId}`,
      )
      .pipe(map((res) => (Array.isArray(res?.result) ? res.result : [])));
  }

  checkVerified(phone: string, otp: string, appId: number = 2): Observable<any> {
    const payload: CheckPhoneVerifiedPayload = {
      appId,
      phone,
      otp
    };
    return this._http.post(USER_API_ENDPOINTS.checkPhoneVerified, payload);
  }
}
