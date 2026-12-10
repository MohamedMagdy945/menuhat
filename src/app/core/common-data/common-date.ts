import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../environments/environment';
import { Observable } from 'rxjs';
import { DropdownItem } from '../models/dropdown-item.model';
@Injectable({
  providedIn: 'root',
})
export class CommonDateService {
  private readonly _HttpClient = inject(HttpClient);

  getGovernments(): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(`${environment.apiUrl}/CommonData/FillGovernmentsDropdown`);
  }

  getCitiesByGovernmentId(governmentId: number): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(`${environment.apiUrl}/CommonData/FillCitiesDropdown/${governmentId}`);
  }

  getOrderStatuses(): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(`${environment.apiUrl}/CommonData/FillOrderStatusDropdown`);
  }

  /** Owner/menu order statuses: 1 pending, 2 preparing, 3 out for delivery, 4 completed, 5 rejected, 6 cancelled. */
  getMenuOrderStatuses(): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(`${environment.apiUrl}/CommonData/FillMenuOrderStatusDropdown`);
  }

  getOrderTypes(): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(`${environment.apiUrl}/CommonData/FillOrderTypesDropdown`);
  }

  getFields(): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(`${environment.apiUrl}/CommonData/FillFieldsDropdown`);
  }

  getOrderConditions(): Observable<DropdownItem[]> {
    return this._HttpClient.get<DropdownItem[]>(`${environment.apiUrl}/CommonData/FillOrderConditionsDropdown`);
  }
}
