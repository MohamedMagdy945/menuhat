import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../core/environments/environment';
import { ForgetPasswordRequest } from '../models/forget-password-request.model';
import { SendOtpRequest } from '../models/send-otp-request.model';

/** Forgotten password: e-mail OTP (Auth/SendOtp, isForRegister false) → Auth/forgetPassword. */
@Injectable({
  providedIn: 'root',
})
export class PasswordResetService {
  private readonly _http = inject(HttpClient);
  private readonly _url = `${environment.apiUrl}/Auth`;

  sendOtp(body: SendOtpRequest): Observable<{ message?: string; data?: unknown }> {
    return this._http.post<{ message?: string; data?: unknown }>(`${this._url}/SendOtp`, body);
  }

  resetPassword(body: ForgetPasswordRequest): Observable<{ message?: string; data?: unknown }> {
    return this._http.post<{ message?: string; data?: unknown }>(
      `${this._url}/forgetPassword`,
      body,
    );
  }
}
