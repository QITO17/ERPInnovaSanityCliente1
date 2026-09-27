import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { ApiResponse } from '../../../../../core/interfaces/api-response.interface';
import { API_CONFIG } from '../../../../../core/config/api.config';
import { Proveedor, CreateProveedor, UpdateProveedor } from '../models/proveedor.model';

@Injectable({
  providedIn: 'root',
})
export class ProveedoresService {
  private readonly http = inject(HttpClient);

  private readonly url = API_CONFIG.BASE_URL + '/proveedores';

  getAll(): Observable<ApiResponse<Proveedor[]>> {
    return this.http.get<ApiResponse<Proveedor[]>>(this.url);
  }

  getById(id: string): Observable<ApiResponse<Proveedor>> {
    return this.http.get<ApiResponse<Proveedor>>(`${this.url}/${id}`);
  }

  create(
    body: CreateProveedor | Record<string, unknown> | FormData,
  ): Observable<ApiResponse<Proveedor>> {
    return this.http.post<ApiResponse<Proveedor>>(this.url, body);
  }

  update(
    id: string,
    body: UpdateProveedor | Record<string, unknown> | FormData,
  ): Observable<ApiResponse<Proveedor>> {
    return this.http.put<ApiResponse<Proveedor>>(`${this.url}/${id}`, body);
  }

  delete(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }

  descargarDocumento(url: string): Observable<Blob> {
    const ruta = /^https?:\/\//i.test(url)
      ? url
      : `${API_CONFIG.BASE_URL.replace(/\/api$/, '')}${url}`;
    return this.http.get(ruta, { responseType: 'blob' });
  }
}
