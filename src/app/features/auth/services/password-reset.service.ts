import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ForgetPasswordRequest } from '../models/forget-password-request.model';
import { SendOtpRequest } from '../models/send-otp-request.model';
import { USER_API_ENDPOINTS } from '../../../core/constants/user-api.constants';

/** Forgotten password: e-mail OTP (Auth/SendOtp, isForRegister false) → Auth/forgetPassword. */
@Injectable({
  providedIn: 'root',
})
export class PasswordResetService {
  private readonly _http = inject(HttpClient);

  sendOtp(body: SendOtpRequest): Observable<{ message?: string; data?: unknown }> {
    return this._http.post<{ message?: string; data?: unknown }>(USER_API_ENDPOINTS.sendOtp, body);
  }

  resetPassword(body: ForgetPasswordRequest): Observable<{ message?: string; data?: unknown }> {
    return this._http.post<{ message?: string; data?: unknown }>(
      USER_API_ENDPOINTS.forgetPassword,
      body,
    );
  }
}
