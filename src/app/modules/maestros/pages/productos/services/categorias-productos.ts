import { API_CONFIG } from '../../../../../core/config/api.config';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { CategoriaProducto, UnidadMedida } from '../models/producto.model';

interface ApiResponse<T> {
  data: T;
  message?: string;
}

@Injectable({
  providedIn: 'root',
})
export class CategoriasProductosService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${API_CONFIG.BASE_URL}/productos/referencias/categorias`;

  getAll(): Observable<ApiResponse<CategoriaProducto[]>> {
    return this.http.get<ApiResponse<CategoriaProducto[]>>(this.apiUrl);
  }

  private readonly apiUrlUnidades = `${API_CONFIG.BASE_URL}/productos/referencias/unidades-medida`;

  getAllUnidades(): Observable<ApiResponse<UnidadMedida[]>> {
    return this.http.get<ApiResponse<UnidadMedida[]>>(this.apiUrlUnidades);
  }
}
