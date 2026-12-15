/** Body of POST /Auth/forgetPassword (Swagger: ForgetPasswordDto; newPassword min 8 chars). */
export interface ForgetPasswordRequest {
  appId: number;
  email: string;
  otp: string;
  newPassword: string;
  confirmPass: string;
}
