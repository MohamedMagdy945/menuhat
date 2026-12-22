import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { DASHBOARD_API_ENDPOINTS } from '../../../core/constants/dashboard-api.constants';
import { OwnerMenuProfile } from './models/owner-menu-profile.model';

/** Restaurant owner profile fetched from GET /Profile/menu. */
@Injectable({
  providedIn: 'root',
})
export class OwnerProfileService {
  private readonly _http = inject(HttpClient);

  /** GET /Profile/menu → MenuProfileDto */
  getMenuProfile(): Observable<OwnerMenuProfile> {
    return this._http.get<OwnerMenuProfile>(DASHBOARD_API_ENDPOINTS.ownerProfileMenu);
  }
}
