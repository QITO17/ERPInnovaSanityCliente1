import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../../core/interceptors/error.interceptor';
import { API_CONFIG } from '../../../core/config/api.config';
import { ApiResponse } from '../../../core/interfaces/api-response.interface';
import { CatalogosCalidad, FiltrosCalidad, ResultadoCalidad } from './trazabilidad-calidad.models';

@Injectable({ providedIn: 'root' })
export class TrazabilidadCalidadService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.BASE_URL}/reportes/trazabilidad-calidad`;

  catalogos() {
    return this.http.get<ApiResponse<CatalogosCalidad>>(`${this.url}/catalogos`, {
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    });
  }

  consultar(filtros: FiltrosCalidad, pagina = 1, limite = 20) {
    return this.http.get<ApiResponse<ResultadoCalidad>>(this.url, {
      params: new HttpParams({ fromObject: { ...filtros, pagina, limite } }),
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    });
  }
}
