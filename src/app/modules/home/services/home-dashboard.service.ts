import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../../core/config/api.config';
import { ApiResponse } from '../../../core/interfaces/api-response.interface';
import { ResumenCalidad } from '../interfaces/resumen-calidad.interface';

@Injectable({ providedIn: 'root' })
export class HomeDashboardService {
  private readonly http = inject(HttpClient);

  obtenerResumenCalidad(fecha?: string): Observable<ApiResponse<ResumenCalidad>> {
    const params = fecha ? { fecha } : undefined;
    return this.http.get<ApiResponse<ResumenCalidad>>(
      `${API_CONFIG.BASE_URL}/calidad/dashboard/resumen`,
      { params },
    );
  }
}
