import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, finalize, catchError, of, map } from 'rxjs';
import { UserDataService } from '../../../core/services/userData.service';
import { UserProfile } from '../models/user-profile.model';
import { UpdateProfileRequest } from '../models/update-profile-request.model';
import { ChangePasswordRequest } from '../models/change-password-request.model';
import { USER_API_ENDPOINTS } from '../../../core/constants/user-api.constants';

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly userDataService = inject(UserDataService);

  readonly profile = signal<UserProfile | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  /**
   * Fetches profile data from /api/Profile/GetProfileByUserId
   */
  loadProfile(): Observable<UserProfile | null> {
    if (!this.userDataService.getToken()) {
      this.profile.set(null);
      return of(null);
    }

    this.isLoading.set(true);
    this.error.set(null);

    return this.http.get<any>(USER_API_ENDPOINTS.profile).pipe(
      map((res: any) => {
        const data = res?.result !== undefined ? res.result : res;
        return data as UserProfile;
      }),
      tap((data) => {
        this.profile.set(data);
      }),
      catchError((err) => {
        console.error('Error loading user profile:', err);
        this.error.set('تعذر تحميل بيانات الملف الشخصي');
        return of(null);
      }),
      finalize(() => {
        this.isLoading.set(false);
      }),
    );
  }

  /**
   * Updates basic profile info (fullName, defaultLang) via /api/Profile/PutProfile
   */
  updateProfile(data: UpdateProfileRequest): Observable<any> {
    return this.http.put(USER_API_ENDPOINTS.updateProfile, data).pipe(
      tap(() => {
        this.profile.update((p) =>
          p ? { ...p, fullName: data.fullName, defaultLang: data.defaultLang ?? p.defaultLang } : p,
        );
        // Update user data in storage if applicable
        const current = this.userDataService.currentUser();
        if (current) {
          this.userDataService.setUserData({
            ...current,
            fullName: data.fullName,
            defaultLang: data.defaultLang ?? current.defaultLang ?? 'ar',
          });
        }
      }),
    );
  }

  /**
   * Updates user avatar via /api/Profile/UpdatePhoto
   */
  updatePhoto(base64String: string): Observable<any> {
    return this.http
      .put(USER_API_ENDPOINTS.updateProfilePhoto, {
        base64String,
        photoTitle: 'avatar.png',
        photoDiscription: 'User Profile Photo',
      })
      .pipe(
        tap(() => {
          this.profile.update((p) =>
            p
              ? {
                  ...p,
                  photo: {
                    base64String,
                    photoTitle: 'avatar.png',
                    photoDiscription: 'User Profile Photo',
                  },
                }
              : p,
          );
        }),
      );
  }

  /**
   * Deletes avatar photo via /api/Profile/DeletePhoto
   */
  deletePhoto(): Observable<any> {
    return this.http.delete(USER_API_ENDPOINTS.deleteProfilePhoto).pipe(
      tap(() => {
        this.profile.update((p) => (p ? { ...p, photo: null, photoURL: null } : p));
      }),
    );
  }

  /**
   * Changes account password via /api/Auth/changePassword
   */
  changePassword(data: ChangePasswordRequest): Observable<any> {
    return this.http.post(USER_API_ENDPOINTS.changePassword, data);
  }

  /**
   * Deletes user account via /api/Profile/DeleteAccount
   */
  deleteAccount(): Observable<any> {
    return this.http.delete(USER_API_ENDPOINTS.deleteAccount).pipe(
      tap(() => {
        this.userDataService.clearUserData();
      }),
    );
  }
}
