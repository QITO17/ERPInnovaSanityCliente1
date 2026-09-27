import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../../../../../core/interfaces/api-response.interface';
import { API_CONFIG } from '../../../../../core/config/api.config';
import { Cliente, CreateCliente, UpdateCliente } from '../models/cliente.model';

@Injectable({ providedIn: 'root' })
export class ClientesService {
  private readonly http = inject(HttpClient);
  private readonly url = API_CONFIG.BASE_URL + '/clientes';

  getAll(): Observable<ApiResponse<Cliente[]>> {
    return this.http.get<ApiResponse<Cliente[]>>(this.url);
  }
  getById(id: string): Observable<ApiResponse<Cliente>> {
    return this.http.get<ApiResponse<Cliente>>(`${this.url}/${id}`);
  }
  create(
    body: CreateCliente | Record<string, unknown> | FormData,
  ): Observable<ApiResponse<Cliente>> {
    return this.http.post<ApiResponse<Cliente>>(this.url, body);
  }
  update(
    id: string,
    body: UpdateCliente | Record<string, unknown> | FormData,
  ): Observable<ApiResponse<Cliente>> {
    return this.http.put<ApiResponse<Cliente>>(`${this.url}/${id}`, body);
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
