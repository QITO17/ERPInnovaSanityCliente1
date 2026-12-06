import { API_CONFIG } from '../../../../../core/config/api.config';
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';

import { ApiResponse } from '../../../../../core/interfaces/api-response.interface';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../../../../core/interceptors/error.interceptor';
import {
  Producto,
  CreateProducto,
  UpdateProducto,
  CondicionTermica,
  FamiliaMpCarnica,
} from '../models/producto.model';

@Injectable({
  providedIn: 'root',
})
export class ProductosService {
  private readonly http = inject(HttpClient);

  private readonly url = `${API_CONFIG.BASE_URL}/productos`;

  getAll(): Observable<ApiResponse<Producto[]>> {
    return this.http.get<ApiResponse<Producto[]>>(this.url);
  }

  getById(id: string): Observable<ApiResponse<Producto>> {
    return this.http.get<ApiResponse<Producto>>(`${this.url}/${id}`);
  }

  getCondicionesTermicas(): Observable<ApiResponse<CondicionTermica[]>> {
    return this.http.get<ApiResponse<CondicionTermica[]>>(`${this.url}/condiciones-termicas`);
  }

  getFamiliasMpCarnicas(): Observable<ApiResponse<FamiliaMpCarnica[]>> {
    return this.http.get<ApiResponse<FamiliaMpCarnica[]>>(`${this.url}/familias-mp-carnicas`);
  }

  createFamiliaMpCarnica(nombre: string): Observable<ApiResponse<FamiliaMpCarnica>> {
    return this.http.post<ApiResponse<FamiliaMpCarnica>>(`${this.url}/familias-mp-carnicas`, {
      nombre,
    });
  }

  create(body: CreateProducto): Observable<ApiResponse<Producto>> {
    return this.http.post<ApiResponse<Producto>>(this.url, body, {
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    });
  }

  update(id: string, body: UpdateProducto): Observable<ApiResponse<Producto>> {
    return this.http.put<ApiResponse<Producto>>(`${this.url}/${id}`, body, {
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    });
  }

  delete(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
