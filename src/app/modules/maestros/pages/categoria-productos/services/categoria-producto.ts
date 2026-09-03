import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { ApiResponse } from '../../../../../core/interfaces/api-response.interface';
import {
  CategoriaProducto,
  CrearCategoriaProductoDto,
  ActualizarCategoriaProductoDto
} from '../models/categoria-producto.model';
import { API_CONFIG } from '../../../../../core/config/api.config';

@Injectable({
  providedIn: 'root'
})
export class CategoriaProductoService {

  private readonly http = inject(HttpClient);

  private readonly endpoint =
    `${API_CONFIG.BASE_URL}${API_CONFIG.CATEGORIA_PRODUCTOS}`;

  getAll(): Observable<ApiResponse<CategoriaProducto[]>> {

    return this.http.get<ApiResponse<CategoriaProducto[]>>(
      this.endpoint
    );

  }

  getById(id: string): Observable<ApiResponse<CategoriaProducto>> {

    return this.http.get<ApiResponse<CategoriaProducto>>(
      `${this.endpoint}/${id}`
    );

  }

  create(
    body: CrearCategoriaProductoDto
  ): Observable<ApiResponse<CategoriaProducto>> {

    return this.http.post<ApiResponse<CategoriaProducto>>(
      this.endpoint,
      body
    );

  }

  update(
    id: string,
    body: ActualizarCategoriaProductoDto
  ): Observable<ApiResponse<CategoriaProducto>> {

    return this.http.put<ApiResponse<CategoriaProducto>>(
      `${this.endpoint}/${id}`,
      body
    );

  }

  delete(id: string): Observable<ApiResponse<void>> {

    return this.http.delete<ApiResponse<void>>(
      `${this.endpoint}/${id}`
    );

  }

}
