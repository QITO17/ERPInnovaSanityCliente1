import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  Recepcion,
  CreateRecepcion,
  UpdateRecepcion
} from '../models/recepcion.model';

import { ApiResponse } from '../../../core/interfaces/api-response.interface';

@Injectable({
  providedIn: 'root'
})
export class RecepcionService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/recepciones';

  getAll(): Observable<ApiResponse<Recepcion[]>> {
    return this.http.get<ApiResponse<Recepcion[]>>(this.apiUrl);
  }

  getById(id: string): Observable<ApiResponse<Recepcion>> {
    return this.http.get<ApiResponse<Recepcion>>(`${this.apiUrl}/${id}`);
  }

  create(body: CreateRecepcion): Observable<ApiResponse<Recepcion>> {
    return this.http.post<ApiResponse<Recepcion>>(
      this.apiUrl,
      body
    );
  }

  update(
    id: string,
    body: UpdateRecepcion
  ): Observable<ApiResponse<Recepcion>> {
    return this.http.put<ApiResponse<Recepcion>>(
      `${this.apiUrl}/${id}`,
      body
    );
  }

  delete(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(
      `${this.apiUrl}/${id}`
    );
  }
}