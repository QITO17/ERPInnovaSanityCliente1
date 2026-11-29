import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.config';
import { ApiResponse } from '../../../core/interfaces/api-response.interface';
import {
  CambiarLotePayload,
  GuardarOrdenPayload,
  LoteDisponible,
  OrdenProduccion,
  ProductoTerminadoOrden,
  SimulacionOrdenProduccion,
} from '../models/orden-produccion.model';

@Injectable({ providedIn: 'root' })
export class OrdenesProduccionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.BASE_URL}/produccion/ordenes`;

  catalogos(): Observable<ApiResponse<ProductoTerminadoOrden[]>> {
    return this.http.get<ApiResponse<ProductoTerminadoOrden[]>>(`${this.url}/catalogos`);
  }

  listar(
    estado?: string,
    buscar?: string,
    filtros: {
      fechaDesde?: string;
      fechaHasta?: string;
      productoId?: string;
      tipoOrden?: 'OP' | 'OS';
    } = {},
  ): Observable<ApiResponse<OrdenProduccion[]>> {
    let params = new HttpParams();
    if (estado) params = params.set('estado', estado);
    if (buscar) params = params.set('buscar', buscar);
    for (const [clave, valor] of Object.entries(filtros))
      if (valor) params = params.set(clave, valor);
    return this.http.get<ApiResponse<OrdenProduccion[]>>(this.url, { params });
  }

  obtener(id: string): Observable<ApiResponse<OrdenProduccion>> {
    return this.http.get<ApiResponse<OrdenProduccion>>(`${this.url}/${id}`);
  }

  crear(body: GuardarOrdenPayload): Observable<ApiResponse<OrdenProduccion>> {
    return this.http.post<ApiResponse<OrdenProduccion>>(this.url, body);
  }

  actualizar(id: string, body: GuardarOrdenPayload): Observable<ApiResponse<OrdenProduccion>> {
    return this.http.put<ApiResponse<OrdenProduccion>>(`${this.url}/${id}`, body);
  }

  eliminar(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.url}/${id}`);
  }

  simular(id: string): Observable<ApiResponse<OrdenProduccion>> {
    return this.http.post<ApiResponse<OrdenProduccion>>(`${this.url}/${id}/simular`, {});
  }

  confirmarSalidaMp(id: string): Observable<ApiResponse<OrdenProduccion>> {
    return this.http.post<ApiResponse<OrdenProduccion>>(
      `${this.url}/${id}/confirmar-salida-mp`,
      {},
    );
  }

  cancelar(id: string, motivoCancelacion: string): Observable<ApiResponse<OrdenProduccion>> {
    return this.http.patch<ApiResponse<OrdenProduccion>>(`${this.url}/${id}/cancelar`, {
      motivoCancelacion,
    });
  }

  obtenerSimulacion(id: string): Observable<ApiResponse<SimulacionOrdenProduccion | null>> {
    return this.http.get<ApiResponse<SimulacionOrdenProduccion | null>>(
      `${this.url}/${id}/simulacion`,
    );
  }

  lotesDisponibles(ordenId: string, loteId: string): Observable<ApiResponse<LoteDisponible[]>> {
    return this.http.get<ApiResponse<LoteDisponible[]>>(
      `${this.url}/${ordenId}/simulacion/lotes/${loteId}/disponibles`,
    );
  }

  cambiarLote(
    ordenId: string,
    loteId: string,
    body: CambiarLotePayload,
  ): Observable<ApiResponse<OrdenProduccion>> {
    return this.http.patch<ApiResponse<OrdenProduccion>>(
      `${this.url}/${ordenId}/simulacion/lotes/${loteId}`,
      body,
    );
  }
}
