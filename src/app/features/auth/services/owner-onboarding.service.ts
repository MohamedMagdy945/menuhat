import { inject, Injectable } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { UserDataService } from '../../../core/services/userData.service';
import { LoginService } from './login.service';

/**
 * Owner sign-up after the first login (phone verification → create restaurant).
 * The token from that login does not know the new restaurant, so the credentials typed on the
 * login page are kept **in memory only** (never in storage) and `reloginInBackground()` signs in
 * again once the restaurant is created, replacing the session with one that includes it.
 * A page reload loses them; the session then stays as it is.
 */
@Injectable({
  providedIn: 'root',
})
export class OwnerOnboardingService {
  private readonly _login = inject(LoginService);
  private readonly _userData = inject(UserDataService);
  private _credentials: { mobile: string; password: string } | null = null;

  remember(mobile: string, password: string): void {
    this._credentials = { mobile, password };
  }

  clear(): void {
    this._credentials = null;
  }

  /** Signs in again with the remembered credentials; emits true when the session was refreshed. */
  reloginInBackground(): Observable<boolean> {
    const credentials = this._credentials;
    if (!credentials) return of(false);
    return this._login.login(credentials).pipe(
      map((res) => {
        if (!res?.data?.token) return false;
        this._userData.setUserData(res.data, res.data.token);
        this.clear();
        return true;
      }),
      catchError(() => of(false)),
    );
  }
}
