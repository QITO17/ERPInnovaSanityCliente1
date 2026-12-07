import { HttpClient, HttpParams, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.config';
import { ApiResponse } from '../../../core/interfaces/api-response.interface';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../../core/interceptors/error.interceptor';
import {
  CerrarProduccionPayload,
  DetalleControlProduccion,
  GuardarMermaPayload,
  GuardarResultadosPayload,
  MermaProduccion,
  OrdenControlResumen,
  ContextoCalidadProduccion,
  PreparacionCierreProduccion,
  SolicitudCalidadProduccion,
} from '../models/control-produccion.model';

@Injectable({ providedIn: 'root' })
export class ControlProduccionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.BASE_URL}/produccion/control/ordenes`;

  listar(
    buscar = '',
    estado: 'LISTA_PRODUCCION' | 'EN_PRODUCCION' | 'FINALIZADA' = 'EN_PRODUCCION',
  ): Observable<ApiResponse<OrdenControlResumen[]>> {
    let params = new HttpParams();
    if (buscar.trim()) params = params.set('buscar', buscar.trim());
    params = params.set('estado', estado);
    return this.http.get<ApiResponse<OrdenControlResumen[]>>(this.url, { params });
  }

  obtener(id: string): Observable<ApiResponse<DetalleControlProduccion>> {
    return this.http.get<ApiResponse<DetalleControlProduccion>>(`${this.url}/${id}`);
  }

  guardarResultados(
    id: string,
    payload: GuardarResultadosPayload,
  ): Observable<ApiResponse<DetalleControlProduccion>> {
    return this.http.put<ApiResponse<DetalleControlProduccion>>(
      `${this.url}/${id}/resultados`,
      payload,
    );
  }

  iniciarProduccion(
    id: string,
    resultados: Array<{ productoTerminadoId: string; fechaVencimiento: string }>,
  ) {
    return this.http.post<ApiResponse<DetalleControlProduccion>>(`${this.url}/${id}/iniciar`, {
      resultados,
    });
  }

  registrarParcial(id: string, productoTerminadoId: string, cantidad: number) {
    return this.http.post<ApiResponse<DetalleControlProduccion>>(`${this.url}/${id}/parciales`, {
      productoTerminadoId,
      cantidad,
    });
  }

  crearMerma(id: string, payload: GuardarMermaPayload): Observable<ApiResponse<MermaProduccion>> {
    return this.http.post<ApiResponse<MermaProduccion>>(`${this.url}/${id}/mermas`, payload);
  }

  actualizarMerma(
    id: string,
    mermaId: string,
    payload: GuardarMermaPayload,
  ): Observable<ApiResponse<DetalleControlProduccion>> {
    return this.http.put<ApiResponse<DetalleControlProduccion>>(
      `${this.url}/${id}/mermas/${mermaId}`,
      payload,
    );
  }

  eliminarMerma(id: string, mermaId: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.url}/${id}/mermas/${mermaId}`);
  }

  prepararCierre(id: string): Observable<ApiResponse<PreparacionCierreProduccion>> {
    return this.http.post<ApiResponse<PreparacionCierreProduccion>>(
      `${this.url}/${id}/cierre/preparar`,
      {},
    );
  }

  cerrarProduccion(
    id: string,
    payload: CerrarProduccionPayload,
  ): Observable<ApiResponse<DetalleControlProduccion>> {
    return this.http.post<ApiResponse<DetalleControlProduccion>>(
      `${this.url}/${id}/cerrar`,
      payload,
    );
  }

  obtenerCalidad(id: string): Observable<ApiResponse<ContextoCalidadProduccion>> {
    return this.http.get<ApiResponse<ContextoCalidadProduccion>>(`${this.url}/${id}/calidad`, {
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    });
  }

  solicitarInspeccion(
    ordenId: string,
    payload: { formatoId: string; productoId: string | null },
  ): Observable<ApiResponse<SolicitudCalidadProduccion>> {
    return this.http.post<ApiResponse<SolicitudCalidadProduccion>>(
      `${this.url}/${ordenId}/calidad/solicitudes`,
      payload,
      { context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true) },
    );
  }
}
