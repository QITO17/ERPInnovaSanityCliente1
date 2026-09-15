import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { API_CONFIG } from '../../../../core/config/api.config';
import { ApiResponse } from '../../../../core/interfaces/api-response.interface';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../../../core/interceptors/error.interceptor';
export interface Cargo {
  id: string;
  nombre: string;
  descripcion?: string | null;
  estado: boolean;
}
@Injectable({ providedIn: 'root' })
export class CargosService {
  private http = inject(HttpClient);
  private url = API_CONFIG.BASE_URL + '/cargos';
  getAll() {
    return this.http.get<ApiResponse<Cargo[]>>(this.url);
  }
  getById(id: string) {
    return this.http.get<ApiResponse<Cargo>>(this.url + '/' + id);
  }
  create(body: Omit<Cargo, 'id'>) {
    return this.http.post<ApiResponse<Cargo>>(this.url, body);
  }
  update(id: string, body: Omit<Cargo, 'id'>) {
    return this.http.put<ApiResponse<Cargo>>(this.url + '/' + id, body);
  }
  delete(id: string) {
    return this.http.delete<ApiResponse<void>>(this.url + '/' + id, {
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    });
  }
}
