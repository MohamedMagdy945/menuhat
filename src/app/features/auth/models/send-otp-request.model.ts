/** Body of POST /Auth/SendOtp (Swagger: SendEmailDto). */
export interface SendOtpRequest {
  email: string;
  appId: number;
  isForRegister: boolean;
}
