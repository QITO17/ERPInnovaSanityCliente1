import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../../core/interceptors/error.interceptor';
import { API_CONFIG } from '../../../core/config/api.config';
import { ApiResponse } from '../../../core/interfaces/api-response.interface';
import { Criterios, ResultadoTrazabilidad, Sugerencia, TipoBusqueda } from './trazabilidad.models';

@Injectable({ providedIn: 'root' })
export class TrazabilidadService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.BASE_URL}/reportes/trazabilidad`;

  consultar(criterios: Criterios, bloque = '', pagina = 1) {
    const params = new HttpParams({ fromObject: { ...criterios, bloque, pagina } });
    return this.http.get<ApiResponse<ResultadoTrazabilidad>>(`${this.url}/consulta`, {
      params,
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    });
  }

  buscar(tipo: TipoBusqueda, q: string, producto = '') {
    const params = new HttpParams({ fromObject: { tipo, q, producto } });
    return this.http.get<ApiResponse<Sugerencia[]>>(`${this.url}/buscar`, { params });
  }
}
