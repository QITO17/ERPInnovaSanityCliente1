import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.config';
import { ApiResponse } from '../../../core/interfaces/api-response.interface';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../../core/interceptors/error.interceptor';
import {
  ActualizarRecepcionPayload,
  AccionMejoraRecepcion,
  AccionMejoraRecepcionPayload,
  CondicionAmbientalPayload,
  CondicionAmbientalRecepcion,
  CrearRecepcionPayload,
  DetalleRecepcion,
  DetalleRecepcionPayload,
  DocumentoRecepcion,
  Producto,
  Proveedor,
  Recepcion,
  RecepcionVehiculo,
  RecepcionVehiculoPayload,
  ResultadoRecepcion,
  ResultadoRecepcionPayload,
  TemperaturaRecepcion,
  TemperaturaRecepcionPayload,
  UnidadMedida,
  Vehiculo,
  VerificacionRecepcion,
  VerificacionRecepcionPayload,
} from '../models/recepcion.model';

@Injectable({ providedIn: 'root' })
export class RecepcionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = API_CONFIG.BASE_URL;
  private readonly recepcionesUrl = `${this.baseUrl}/recepciones`;
  private readonly referenciasUrl = `${this.recepcionesUrl}/referencias`;
  private readonly proveedoresUrl = `${this.referenciasUrl}/proveedores`;
  private readonly productosUrl = `${this.referenciasUrl}/productos`;
  private readonly unidadesMedidaUrl = `${this.referenciasUrl}/unidades-medida`;
  private readonly vehiculosUrl = `${this.referenciasUrl}/vehiculos`;

  private options(): { context: HttpContext } {
    return {
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    };
  }

  getAll(): Observable<ApiResponse<Recepcion[]>> {
    return this.http.get<ApiResponse<Recepcion[]>>(this.recepcionesUrl, this.options());
  }

  adjuntarDocumento(id: string, archivo: File): Observable<ApiResponse<DocumentoRecepcion>> {
    const body = new FormData();
    body.append('archivo', archivo);
    return this.http.post<ApiResponse<DocumentoRecepcion>>(
      `${this.recepcionesUrl}/${id}/documentos`, body, this.options(),
    );
  }

  descargarDocumento(id: string, documentoId: string): Observable<Blob> {
    return this.http.get(`${this.recepcionesUrl}/${id}/documentos/${documentoId}/descarga`, {
      ...this.options(), responseType: 'blob',
    });
  }

  getById(id: string): Observable<ApiResponse<Recepcion>> {
    return this.http.get<ApiResponse<Recepcion>>(`${this.recepcionesUrl}/${id}`, this.options());
  }

  create(body: CrearRecepcionPayload): Observable<ApiResponse<Recepcion>> {
    return this.http.post<ApiResponse<Recepcion>>(this.recepcionesUrl, body, this.options());
  }

  update(id: string, body: ActualizarRecepcionPayload): Observable<ApiResponse<Recepcion>> {
    return this.http.put<ApiResponse<Recepcion>>(
      `${this.recepcionesUrl}/${id}`,
      body,
      this.options(),
    );
  }

  asignarBodega(id: string, bodegaId: string): Observable<ApiResponse<Recepcion>> {
    return this.http.put<ApiResponse<Recepcion>>(
      `${this.recepcionesUrl}/${id}/bodegas`,
      { bodegaId },
      this.options(),
    );
  }

  finalizar(id: string): Observable<ApiResponse<Recepcion>> {
    return this.http.patch<ApiResponse<Recepcion>>(
      `${this.recepcionesUrl}/${id}/finalizar`,
      {},
      this.options(),
    );
  }

  getDetalles(recepcionId: string): Observable<ApiResponse<DetalleRecepcion[]>> {
    return this.http.get<ApiResponse<DetalleRecepcion[]>>(
      `${this.recepcionesUrl}/${recepcionId}/detalles`,
      this.options(),
    );
  }

  getDetalleById(recepcionId: string, id: string): Observable<ApiResponse<DetalleRecepcion>> {
    return this.http.get<ApiResponse<DetalleRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/detalles/${id}`,
      this.options(),
    );
  }

  createDetalle(
    recepcionId: string,
    body: DetalleRecepcionPayload,
  ): Observable<ApiResponse<DetalleRecepcion>> {
    return this.http.post<ApiResponse<DetalleRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/detalles`,
      body,
      this.options(),
    );
  }

  updateDetalle(
    recepcionId: string,
    id: string,
    body: DetalleRecepcionPayload,
  ): Observable<ApiResponse<DetalleRecepcion>> {
    return this.http.put<ApiResponse<DetalleRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/detalles/${id}`,
      body,
      this.options(),
    );
  }

  deleteDetalle(recepcionId: string, id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(
      `${this.recepcionesUrl}/${recepcionId}/detalles/${id}`,
      this.options(),
    );
  }

  getVehiculosRecepcion(recepcionId: string): Observable<ApiResponse<RecepcionVehiculo[]>> {
    return this.http.get<ApiResponse<RecepcionVehiculo[]>>(
      `${this.recepcionesUrl}/${recepcionId}/vehiculos`,
      this.options(),
    );
  }

  getVehiculoById(recepcionId: string, id: string): Observable<ApiResponse<RecepcionVehiculo>> {
    return this.http.get<ApiResponse<RecepcionVehiculo>>(
      `${this.recepcionesUrl}/${recepcionId}/vehiculos/${id}`,
      this.options(),
    );
  }

  createVehiculo(
    recepcionId: string,
    body: RecepcionVehiculoPayload,
  ): Observable<ApiResponse<RecepcionVehiculo>> {
    return this.http.post<ApiResponse<RecepcionVehiculo>>(
      `${this.recepcionesUrl}/${recepcionId}/vehiculos`,
      body,
      this.options(),
    );
  }

  updateVehiculo(
    recepcionId: string,
    id: string,
    body: RecepcionVehiculoPayload,
  ): Observable<ApiResponse<RecepcionVehiculo>> {
    return this.http.put<ApiResponse<RecepcionVehiculo>>(
      `${this.recepcionesUrl}/${recepcionId}/vehiculos/${id}`,
      body,
      this.options(),
    );
  }

  deleteVehiculo(recepcionId: string, id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(
      `${this.recepcionesUrl}/${recepcionId}/vehiculos/${id}`,
      this.options(),
    );
  }

  getTemperaturas(recepcionId: string): Observable<ApiResponse<TemperaturaRecepcion[]>> {
    return this.http.get<ApiResponse<TemperaturaRecepcion[]>>(
      `${this.recepcionesUrl}/${recepcionId}/temperaturas`,
      this.options(),
    );
  }

  getTemperaturaById(
    recepcionId: string,
    id: string,
  ): Observable<ApiResponse<TemperaturaRecepcion>> {
    return this.http.get<ApiResponse<TemperaturaRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/temperaturas/${id}`,
      this.options(),
    );
  }

  createTemperatura(
    recepcionId: string,
    body: TemperaturaRecepcionPayload,
  ): Observable<ApiResponse<TemperaturaRecepcion>> {
    return this.http.post<ApiResponse<TemperaturaRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/temperaturas`,
      body,
      this.options(),
    );
  }

  updateTemperatura(
    recepcionId: string,
    id: string,
    body: TemperaturaRecepcionPayload,
  ): Observable<ApiResponse<TemperaturaRecepcion>> {
    return this.http.put<ApiResponse<TemperaturaRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/temperaturas/${id}`,
      body,
      this.options(),
    );
  }

  deleteTemperatura(recepcionId: string, id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(
      `${this.recepcionesUrl}/${recepcionId}/temperaturas/${id}`,
      this.options(),
    );
  }

  getVerificacion(recepcionId: string): Observable<ApiResponse<VerificacionRecepcion>> {
    return this.http.get<ApiResponse<VerificacionRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/verificacion`,
      this.options(),
    );
  }

  createVerificacion(
    recepcionId: string,
    body: VerificacionRecepcionPayload,
  ): Observable<ApiResponse<VerificacionRecepcion>> {
    return this.http.post<ApiResponse<VerificacionRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/verificacion`,
      body,
      this.options(),
    );
  }

  updateVerificacion(
    recepcionId: string,
    body: VerificacionRecepcionPayload,
  ): Observable<ApiResponse<VerificacionRecepcion>> {
    return this.http.put<ApiResponse<VerificacionRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/verificacion`,
      body,
      this.options(),
    );
  }

  updateAccionMejora(
    recepcionId: string,
    id: string,
    body: AccionMejoraRecepcionPayload,
  ): Observable<ApiResponse<AccionMejoraRecepcion>> {
    return this.http.put<ApiResponse<AccionMejoraRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/acciones-mejora/${id}`,
      body,
      this.options(),
    );
  }

  getCondicionAmbiental(recepcionId: string): Observable<ApiResponse<CondicionAmbientalRecepcion>> {
    return this.http.get<ApiResponse<CondicionAmbientalRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/condicion-ambiental`,
      this.options(),
    );
  }

  createCondicionAmbiental(
    recepcionId: string,
    body: CondicionAmbientalPayload,
  ): Observable<ApiResponse<CondicionAmbientalRecepcion>> {
    return this.http.post<ApiResponse<CondicionAmbientalRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/condicion-ambiental`,
      body,
      this.options(),
    );
  }

  updateCondicionAmbiental(
    recepcionId: string,
    body: CondicionAmbientalPayload,
  ): Observable<ApiResponse<CondicionAmbientalRecepcion>> {
    return this.http.put<ApiResponse<CondicionAmbientalRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/condicion-ambiental`,
      body,
      this.options(),
    );
  }

  getResultado(recepcionId: string): Observable<ApiResponse<ResultadoRecepcion>> {
    return this.http.get<ApiResponse<ResultadoRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/resultado`,
      this.options(),
    );
  }

  createResultado(
    recepcionId: string,
    body: ResultadoRecepcionPayload,
  ): Observable<ApiResponse<ResultadoRecepcion>> {
    return this.http.post<ApiResponse<ResultadoRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/resultado`,
      body,
      this.options(),
    );
  }

  updateResultado(
    recepcionId: string,
    body: ResultadoRecepcionPayload,
  ): Observable<ApiResponse<ResultadoRecepcion>> {
    return this.http.put<ApiResponse<ResultadoRecepcion>>(
      `${this.recepcionesUrl}/${recepcionId}/resultado`,
      body,
      this.options(),
    );
  }

  getProveedores(search = ''): Observable<ApiResponse<Proveedor[]>> {
    const params = new HttpParams().set('search', search.trim());
    return this.http.get<ApiResponse<Proveedor[]>>(this.proveedoresUrl, {
      ...this.options(),
      params,
    });
  }

  getProductos(search = ''): Observable<ApiResponse<Producto[]>> {
    const params = new HttpParams()
      .set('search', search.trim())
      .set('tipoProducto', 'MP,INSUMO,EMPAQUE');
    return this.http.get<ApiResponse<Producto[]>>(this.productosUrl, {
      ...this.options(),
      params,
    });
  }

  getUnidadesMedida(): Observable<ApiResponse<UnidadMedida[]>> {
    return this.http.get<ApiResponse<UnidadMedida[]>>(this.unidadesMedidaUrl, this.options());
  }

  getVehiculosCatalogo(): Observable<ApiResponse<Vehiculo[]>> {
    return this.http.get<ApiResponse<Vehiculo[]>>(this.vehiculosUrl, this.options());
  }
}
