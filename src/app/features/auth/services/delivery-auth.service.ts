import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../core/environments/environment';
import { DeliveryCompanyAccount } from '../models/delivery-company-account.model';
import { DeliveryDriverAccount } from '../models/delivery-driver-account.model';
import { DeliveryLoginRequest } from '../models/delivery-login-request.model';
import { DeliveryLoginResponse } from '../models/delivery-login-response.model';
import { DeliverySendOtpRequest } from '../models/delivery-send-otp-request.model';
import { ValidateOtpPayload } from '../models/validate-otp-payload.model';
import { DeliveryCompanyRegisterRequest } from '../models/delivery-company-register-request.model';

/** Delivery companies / drivers sign-in (POST /DeliveryCompany/login?IsDelivery=). */
@Injectable({
  providedIn: 'root',
})
export class DeliveryAuthService {
  private readonly _http = inject(HttpClient);
  private readonly _url = `${environment.apiUrl}/DeliveryCompany/login`;

  /** IsDelivery=false → delivery company account. */
  loginCompany(
    body: DeliveryLoginRequest,
  ): Observable<DeliveryLoginResponse<DeliveryCompanyAccount>> {
    const params = new HttpParams().set('IsDelivery', false);
    return this._http.post<DeliveryLoginResponse<DeliveryCompanyAccount>>(this._url, body, {
      params,
    });
  }

  /** IsDelivery=true → delivery driver (مندوب) account. */
  loginDriver(
    body: DeliveryLoginRequest,
  ): Observable<DeliveryLoginResponse<DeliveryDriverAccount>> {
    const params = new HttpParams().set('IsDelivery', true);
    return this._http.post<DeliveryLoginResponse<DeliveryDriverAccount>>(this._url, body, {
      params,
    });
  }

  /** Registration step 1: email OTP for a new delivery company → `{ message, data: true }`. */
  sendRegisterOtp(body: DeliverySendOtpRequest): Observable<DeliveryLoginResponse<boolean>> {
    return this._http.post<DeliveryLoginResponse<boolean>>(
      `${environment.apiUrl}/DeliveryCompany/SendGamilOtp`,
      body,
    );
  }

  /** Registration step 2: check the emailed code → `{ message, data }`. */
  validateRegisterOtp(body: ValidateOtpPayload): Observable<DeliveryLoginResponse<boolean>> {
    return this._http.post<DeliveryLoginResponse<boolean>>(
      `${environment.apiUrl}/DeliveryCompany/ValidateGamilOtp`,
      body,
    );
  }

  /**
   * Admin approval status of a registered company: GET /DeliveryCompany/CheckActivation?gmail=
   * → plain `true` / `false` (404 `{ message }` when the email is unknown).
   */
  checkActivation(email: string): Observable<boolean> {
    return this._http
      .get<boolean | DeliveryLoginResponse<boolean>>(
        `${environment.apiUrl}/DeliveryCompany/CheckActivation`,
        { params: new HttpParams().set('gmail', email) },
      )
      .pipe(
        map((res) => (typeof res === 'object' && res !== null ? res.data === true : res === true)),
      );
  }

  /** Registration step 3: create the company account → `{ message, data: string }`. */
  registerCompany(body: DeliveryCompanyRegisterRequest): Observable<DeliveryLoginResponse<string>> {
    return this._http.post<DeliveryLoginResponse<string>>(
      `${environment.apiUrl}/DeliveryCompany/Register`,
      body,
    );
  }
}
