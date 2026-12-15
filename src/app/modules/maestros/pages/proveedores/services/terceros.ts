import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../../../../../core/interfaces/api-response.interface';
import { API_CONFIG } from '../../../../../core/config/api.config';
import { Proveedor } from '../models/proveedor.model';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../../../../core/interceptors/error.interceptor';

@Injectable({ providedIn: 'root' })
export class TercerosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.BASE_URL}/terceros`;

  getAll(): Observable<ApiResponse<Proveedor[]>> {
    return this.http.get<ApiResponse<Proveedor[]>>(this.url, {
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    });
  }

  getById(id: string): Observable<ApiResponse<Proveedor>> {
    return this.http.get<ApiResponse<Proveedor>>(`${this.url}/${id}`, {
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    });
  }

  descargarDocumento(url: string): Observable<Blob> {
    const ruta = /^https?:\/\//i.test(url)
      ? url
      : `${API_CONFIG.BASE_URL.replace(/\/api$/, '')}${url}`;
    return this.http.get(ruta, {
      responseType: 'blob',
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    });
  }

  create(body: Record<string, unknown> | FormData): Observable<ApiResponse<Proveedor>> {
    return this.http.post<ApiResponse<Proveedor>>(this.url, body, {
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    });
  }

  update(id: string, body: Record<string, unknown> | FormData): Observable<ApiResponse<Proveedor>> {
    return this.http.put<ApiResponse<Proveedor>>(`${this.url}/${id}`, body, {
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    });
  }

  delete(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
