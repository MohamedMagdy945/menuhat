import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { RegisterRequest } from '../models/register-request.model';
import { USER_API_ENDPOINTS } from '../../../core/constants/user-api.constants';

@Service()
export class RegisterService {
  private readonly _HttpClient = inject(HttpClient);

  sendemail(data: object): Observable<any> {
    return this._HttpClient.post(USER_API_ENDPOINTS.sendOtp, data);
  }

  ValidateOtp(data: object): Observable<any> {
    return this._HttpClient.post(USER_API_ENDPOINTS.validateOtp, data);
  }

  SetRegister(data: RegisterRequest | object): Observable<any> {
    return this._HttpClient.post(USER_API_ENDPOINTS.register, data);
  }

  recievePhoneVerification(data: { appId?: number; phone: string }): Observable<any> {
    const payload = { appId: data.appId ?? 2, phone: data.phone };
    return this._HttpClient.post(USER_API_ENDPOINTS.receivePhoneVerification, payload);
  }

  checkPhoneVerified(data: { appId?: number; phone: string; otp: string }): Observable<any> {
    const payload = { appId: data.appId ?? 2, phone: data.phone, otp: data.otp };
    return this._HttpClient.post(USER_API_ENDPOINTS.checkPhoneVerified, payload);
  }

}
