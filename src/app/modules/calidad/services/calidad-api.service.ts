import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../../core/config/api.config';
import { ApiResponse } from '../../../core/interfaces/api-response.interface';
import {
  AccionCriterio, AccionRegla, CampoFormato, CategoriaElemento, ChecklistSeccion,
  CondicionRegla, CriterioInspeccion, ElementoInspeccion, FormatoCalidad, MaestroCalidad,
  OpcionCampo, RecursoCalidad, RecursoReglas, ReglaCalidad, SeccionFormato, VersionFormato
} from '../models/calidad.models';

type CalidadEntity = MaestroCalidad | FormatoCalidad | VersionFormato | SeccionFormato |
  CampoFormato | OpcionCampo | CategoriaElemento | ElementoInspeccion |
  CriterioInspeccion | AccionCriterio | ChecklistSeccion;
type ReglaEntity = ReglaCalidad | CondicionRegla | AccionRegla;

@Injectable({ providedIn: 'root' })
export class CalidadApiService {
  private readonly http = inject(HttpClient);
  private readonly calidadUrl = `${API_CONFIG.BASE_URL}/calidad`;
  private readonly reglasUrl = `${API_CONFIG.BASE_URL}/reglas`;

  listar<T extends CalidadEntity>(recurso: RecursoCalidad): Observable<ApiResponse<T[]>> {
    return this.http.get<ApiResponse<T[]>>(`${this.calidadUrl}/${recurso}`);
  }

  listarElementos(filtros?: { categoriaId?: string; estado?: boolean }): Observable<ApiResponse<ElementoInspeccion[]>> {
    const params: Record<string, string> = {};
    if (filtros?.categoriaId) params['categoria_id'] = filtros.categoriaId;
    if (filtros?.estado !== undefined) params['estado'] = String(filtros.estado);
    return this.http.get<ApiResponse<ElementoInspeccion[]>>(`${this.calidadUrl}/elementos-inspeccion`, { params });
  }

  obtener<T extends CalidadEntity>(recurso: RecursoCalidad, id: string): Observable<ApiResponse<T>> {
    return this.http.get<ApiResponse<T>>(`${this.calidadUrl}/${recurso}/${id}`);
  }

  crear<T extends CalidadEntity>(recurso: RecursoCalidad, body: Partial<T>): Observable<ApiResponse<T>> {
    return this.http.post<ApiResponse<T>>(`${this.calidadUrl}/${recurso}`, body);
  }

  actualizar<T extends CalidadEntity>(recurso: RecursoCalidad, id: string, body: Partial<T>): Observable<ApiResponse<T>> {
    return this.http.put<ApiResponse<T>>(`${this.calidadUrl}/${recurso}/${id}`, body);
  }

  desactivar<T extends CalidadEntity>(recurso: RecursoCalidad, id: string): Observable<ApiResponse<T>> {
    return this.http.delete<ApiResponse<T>>(`${this.calidadUrl}/${recurso}/${id}`);
  }

  listarVersiones(formatoId: string): Observable<ApiResponse<VersionFormato[]>> {
    return this.http.get<ApiResponse<VersionFormato[]>>(`${this.calidadUrl}/formatos/${formatoId}/versiones`);
  }

  crearVersion(formatoId: string, body: Partial<VersionFormato>): Observable<ApiResponse<VersionFormato>> {
    return this.http.post<ApiResponse<VersionFormato>>(`${this.calidadUrl}/formatos/${formatoId}/versiones`, body);
  }

  obtenerVersionCompleta(id: string): Observable<ApiResponse<VersionFormato>> {
    return this.http.get<ApiResponse<VersionFormato>>(`${this.calidadUrl}/versiones-formato/${id}/completa`);
  }

  listarReglas<T extends ReglaEntity>(recurso: RecursoReglas): Observable<ApiResponse<T[]>> {
    return this.http.get<ApiResponse<T[]>>(`${this.reglasUrl}/${recurso}`);
  }

  crearRegla<T extends ReglaEntity>(recurso: RecursoReglas, body: Partial<T>): Observable<ApiResponse<T>> {
    return this.http.post<ApiResponse<T>>(`${this.reglasUrl}/${recurso}`, body);
  }

  actualizarRegla<T extends ReglaEntity>(recurso: RecursoReglas, id: string, body: Partial<T>): Observable<ApiResponse<T>> {
    return this.http.put<ApiResponse<T>>(`${this.reglasUrl}/${recurso}/${id}`, body);
  }

  desactivarRegla<T extends ReglaEntity>(recurso: RecursoReglas, id: string): Observable<ApiResponse<T>> {
    return this.http.delete<ApiResponse<T>>(`${this.reglasUrl}/${recurso}/${id}`);
  }
}
