import { API_CONFIG } from '../../../../core/config/api.config';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../../../../core/interfaces/api-response.interface';
import { Role, CreateRole, UpdateRole } from '../models/role.model';

@Injectable({
  providedIn: 'root',
})
export class RolesService {
  private readonly http = inject(HttpClient);

  private readonly url = `${API_CONFIG.BASE_URL}/roles`;

  getAll(): Observable<ApiResponse<Role[]>> {
    return this.http.get<ApiResponse<Role[]>>(this.url);
  }

  create(body: CreateRole): Observable<ApiResponse<Role>> {
    return this.http.post<ApiResponse<Role>>(this.url, body);
  }

  update(id: string, body: UpdateRole): Observable<ApiResponse<Role>> {
    return this.http.put<ApiResponse<Role>>(`${this.url}/${id}`, body);
  }

  delete(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
