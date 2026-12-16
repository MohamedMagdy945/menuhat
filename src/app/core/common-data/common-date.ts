import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { DropdownItem } from '../models/dropdown-item.model';
import { USER_API_ENDPOINTS } from '../constants/user-api.constants';
@Injectable({
  providedIn: 'root',
})
export class CommonDateService {
  private readonly _HttpClient = inject(HttpClient);

  getGovernments(): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(USER_API_ENDPOINTS.governments);
  }

  getCitiesByGovernmentId(governmentId: number): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(`${USER_API_ENDPOINTS.cities}/${governmentId}`);
  }

  getOrderStatuses(): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(USER_API_ENDPOINTS.orderStatuses);
  }

  /** Owner/menu order statuses: 1 pending, 2 preparing, 3 out for delivery, 4 completed, 5 rejected, 6 cancelled. */
  getMenuOrderStatuses(): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(USER_API_ENDPOINTS.menuOrderStatuses);
  }

  getOrderTypes(): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(USER_API_ENDPOINTS.orderTypes);
  }

  getFields(): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(USER_API_ENDPOINTS.fields);
  }

  getOrderConditions(): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(USER_API_ENDPOINTS.orderConditions);
  }
}
