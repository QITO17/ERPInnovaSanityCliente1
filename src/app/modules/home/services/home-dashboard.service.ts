import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../../core/config/api.config';
import { ApiResponse } from '../../../core/interfaces/api-response.interface';
import { ResumenCalidad } from '../interfaces/resumen-calidad.interface';
import { ResumenProduccion } from '../interfaces/resumen-produccion.interface';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../../core/interceptors/error.interceptor';

@Injectable({ providedIn: 'root' })
export class HomeDashboardService {
  private readonly http = inject(HttpClient);

  obtenerResumenProduccion(anio: number, mes: number): Observable<ApiResponse<ResumenProduccion>> {
    return this.http.get<ApiResponse<ResumenProduccion>>(
      `${API_CONFIG.BASE_URL}/produccion/dashboard/resumen`,
      {
        params: { anio, mes },
        context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
      },
    );
  }

  obtenerResumenCalidad(fecha?: string): Observable<ApiResponse<ResumenCalidad>> {
    const params = fecha ? { fecha } : undefined;
    return this.http.get<ApiResponse<ResumenCalidad>>(
      `${API_CONFIG.BASE_URL}/calidad/dashboard/resumen`,
      { params },
    );
  }
}
