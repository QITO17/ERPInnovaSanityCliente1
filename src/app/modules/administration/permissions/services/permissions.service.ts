import { API_CONFIG } from '../../../../core/config/api.config';
import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiResponse } from '../../../../core/interfaces/api-response.interface';
import { Permission, CreatePermission, UpdatePermission } from '../models/permission.model';

@Injectable({
  providedIn: 'root',
})
export class PermissionsService {
  private readonly http = inject(HttpClient);

  private readonly API = `${API_CONFIG.BASE_URL}/permisos`;

  getAll() {
    return this.http.get<ApiResponse<Permission[]>>(this.API);
  }

  getById(id: string) {
    return this.http.get<ApiResponse<Permission>>(`${this.API}/${id}`);
  }

  create(body: CreatePermission) {
    return this.http.post<ApiResponse<Permission>>(this.API, body);
  }

  update(id: string, body: UpdatePermission) {
    return this.http.put<ApiResponse<Permission>>(`${this.API}/${id}`, body);
  }

  delete(id: string) {
    return this.http.delete<ApiResponse<void>>(`${this.API}/${id}`);
  }
}
