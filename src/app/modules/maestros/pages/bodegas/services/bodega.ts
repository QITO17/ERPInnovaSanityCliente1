import { API_CONFIG } from '../../../../../core/config/api.config';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { ApiResponse } from '../../../../../core/interfaces/api-response.interface';

import { Bodega, CreateBodega, UpdateBodega } from '../models/bodega.model';

@Injectable({
  providedIn: 'root',
})
export class BodegaService {
  private readonly http = inject(HttpClient);

  private readonly url = `${API_CONFIG.BASE_URL}/bodegas`;

  getAll(): Observable<ApiResponse<Bodega[]>> {
    return this.http.get<ApiResponse<Bodega[]>>(this.url);
  }

  getForReception(): Observable<ApiResponse<Bodega[]>> {
    return this.http.get<ApiResponse<Bodega[]>>(
      `${API_CONFIG.BASE_URL}/recepciones/referencias/bodegas`,
    );
  }

  getById(id: string): Observable<ApiResponse<Bodega>> {
    return this.http.get<ApiResponse<Bodega>>(`${this.url}/${id}`);
  }

  create(body: CreateBodega): Observable<ApiResponse<Bodega>> {
    return this.http.post<ApiResponse<Bodega>>(this.url, body);
  }

  update(id: string, body: UpdateBodega): Observable<ApiResponse<Bodega>> {
    return this.http.put<ApiResponse<Bodega>>(`${this.url}/${id}`, body);
  }

  delete(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
