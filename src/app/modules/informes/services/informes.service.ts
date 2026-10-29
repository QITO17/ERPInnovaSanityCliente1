import { HttpClient, HttpContext, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../../core/config/api.config';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../../core/interceptors/error.interceptor';

export interface FiltrosLotesTrazabilidad {
  lote?: string; productoId?: string; ordenProduccionId?: string; estadoOrden?: string;
  fechaDesde?: string; fechaHasta?: string; pagina: number; limite: number;
}
export type RegistroTrazabilidad = Record<string, unknown>;

@Injectable({ providedIn: 'root' })
export class InformesService {
  private readonly http = inject(HttpClient);
  private readonly trazabilidadUrl = `${API_CONFIG.BASE_URL}/trazabilidad`;
  private readonly url = `${this.trazabilidadUrl}/lotes`;
  private readonly context = new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true);

  buscarLotes(filtros: FiltrosLotesTrazabilidad): Observable<unknown> {
    return this.http.get<unknown>(this.url, { params: parametros(filtros), context: this.context });
  }
  consultarLote(lote: string, productoId?: string, ordenProduccionId?: string): Observable<unknown> {
    return this.http.get<unknown>(`${this.url}/${encodeURIComponent(lote)}`, {
      params: identificadores(productoId, ordenProduccionId), context: this.context,
    });
  }
  descargarPdf(lote: string, productoId?: string, ordenProduccionId?: string): Observable<HttpResponse<Blob>> {
    return this.http.get(`${this.url}/${encodeURIComponent(lote)}/pdf`, {
      params: identificadores(productoId, ordenProduccionId), responseType: 'blob',
      observe: 'response', context: this.context,
    });
  }
  consultarMateriaPrima(productoId: string, lote: string): Observable<unknown> {
    return this.http.get<unknown>(
      `${this.trazabilidadUrl}/materias-primas/${encodeURIComponent(productoId)}/lotes/${encodeURIComponent(lote)}`,
      { context: this.context },
    );
  }
}

function parametros(filtros: FiltrosLotesTrazabilidad): HttpParams {
  let params = new HttpParams().set('pagina', filtros.pagina).set('limite', filtros.limite);
  for (const key of ['lote', 'productoId', 'ordenProduccionId', 'estadoOrden', 'fechaDesde', 'fechaHasta'] as const) {
    const value = filtros[key]?.trim();
    if (value) params = params.set(key, value);
  }
  return params;
}
function identificadores(productoId?: string, ordenProduccionId?: string): HttpParams {
  let params = new HttpParams();
  if (productoId) params = params.set('productoId', productoId);
  if (ordenProduccionId) params = params.set('ordenProduccionId', ordenProduccionId);
  return params;
}
