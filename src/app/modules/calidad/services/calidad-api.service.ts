import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../../core/config/api.config';
import { ApiResponse } from '../../../core/interfaces/api-response.interface';
import { SolicitudCalidadProduccion } from '../../produccion/models/control-produccion.model';
import {
  AccionCorrectiva,
  AccionCriterio,
  AccionRegla,
  AprobadorAccionCorrectiva,
  AsignacionCampoAccion,
  AsignacionInspector,
  CampoAccionCorrectiva,
  CampoAccionInstancia,
  CampoFormato,
  CategoriaElemento,
  CategoriaLugarFormato,
  CategoriaLugarInspeccion,
  ChecklistSeccion,
  CondicionRegla,
  CriterioInspeccion,
  ElementoInspeccion,
  EvidenciaAccion,
  FormatoCalidad,
  ConfiguracionLugaresFormato,
  MaestroCalidad,
  InspeccionCalidad,
  LugarInspeccion,
  OpcionCampo,
  ProgramaCalidad,
  ProgramacionFormato,
  RecursoCalidad,
  RecursoReglas,
  RespuestaInspeccion,
  ReglaCalidad,
  SeccionFormato,
  TareaAccionCorrectiva,
  UsuarioResumen,
  VersionFormato,
} from '../models/calidad.models';

type CalidadEntity =
  | MaestroCalidad
  | FormatoCalidad
  | VersionFormato
  | SeccionFormato
  | CampoFormato
  | OpcionCampo
  | CategoriaElemento
  | ElementoInspeccion
  | CriterioInspeccion
  | AccionCriterio
  | ChecklistSeccion
  | ProgramaCalidad
  | CampoAccionCorrectiva;
type ReglaEntity = ReglaCalidad | CondicionRegla | AccionRegla;

@Injectable({ providedIn: 'root' })
export class CalidadApiService {
  private readonly http = inject(HttpClient);
  private readonly calidadUrl = `${API_CONFIG.BASE_URL}/calidad`;
  private readonly reglasUrl = `${API_CONFIG.BASE_URL}/reglas`;

  solicitudesProduccion(): Observable<ApiResponse<SolicitudCalidadProduccion[]>> {
    return this.http.get<ApiResponse<SolicitudCalidadProduccion[]>>(
      `${this.calidadUrl}/produccion/solicitudes`,
    );
  }
  atenderSolicitudProduccion(id: string): Observable<ApiResponse<InspeccionCalidad>> {
    return this.http.post<ApiResponse<InspeccionCalidad>>(
      `${this.calidadUrl}/produccion/solicitudes/${id}/atender`,
      {},
    );
  }

  listar<T extends CalidadEntity>(recurso: RecursoCalidad): Observable<ApiResponse<T[]>> {
    return this.http.get<ApiResponse<T[]>>(`${this.calidadUrl}/${recurso}`);
  }

  listarElementos(filtros?: {
    categoriaId?: string;
    estado?: boolean;
  }): Observable<ApiResponse<ElementoInspeccion[]>> {
    const params: Record<string, string> = {};
    if (filtros?.categoriaId) params['categoria_id'] = filtros.categoriaId;
    if (filtros?.estado !== undefined) params['estado'] = String(filtros.estado);
    return this.http.get<ApiResponse<ElementoInspeccion[]>>(
      `${this.calidadUrl}/elementos-inspeccion`,
      { params },
    );
  }

  obtener<T extends CalidadEntity>(
    recurso: RecursoCalidad,
    id: string,
  ): Observable<ApiResponse<T>> {
    return this.http.get<ApiResponse<T>>(`${this.calidadUrl}/${recurso}/${id}`);
  }

  crear<T extends CalidadEntity>(
    recurso: RecursoCalidad,
    body: Partial<T>,
  ): Observable<ApiResponse<T>> {
    return this.http.post<ApiResponse<T>>(`${this.calidadUrl}/${recurso}`, body);
  }

  actualizar<T extends CalidadEntity>(
    recurso: RecursoCalidad,
    id: string,
    body: Partial<T>,
  ): Observable<ApiResponse<T>> {
    return this.http.put<ApiResponse<T>>(`${this.calidadUrl}/${recurso}/${id}`, body);
  }

  desactivar<T extends CalidadEntity>(
    recurso: RecursoCalidad,
    id: string,
  ): Observable<ApiResponse<T>> {
    return this.http.delete<ApiResponse<T>>(`${this.calidadUrl}/${recurso}/${id}`);
  }

  listarVersiones(formatoId: string): Observable<ApiResponse<VersionFormato[]>> {
    return this.http.get<ApiResponse<VersionFormato[]>>(
      `${this.calidadUrl}/formatos/${formatoId}/versiones`,
    );
  }

  crearVersion(
    formatoId: string,
    body: Partial<VersionFormato>,
  ): Observable<ApiResponse<VersionFormato>> {
    return this.http.post<ApiResponse<VersionFormato>>(
      `${this.calidadUrl}/formatos/${formatoId}/versiones`,
      body,
    );
  }

  obtenerVersionCompleta(id: string): Observable<ApiResponse<VersionFormato>> {
    return this.http.get<ApiResponse<VersionFormato>>(
      `${this.calidadUrl}/versiones-formato/${id}/completa`,
    );
  }

  guardarPrograma(
    id: string | null,
    datos: Pick<ProgramaCalidad, 'nombre' | 'descripcion' | 'estado'>,
    archivo?: File | null,
  ): Observable<ApiResponse<ProgramaCalidad>> {
    const form = new FormData();
    form.append('nombre', datos.nombre);
    form.append('descripcion', datos.descripcion ?? '');
    form.append('estado', String(datos.estado));
    if (archivo) form.append('archivo_pdf', archivo);
    return id
      ? this.http.put<ApiResponse<ProgramaCalidad>>(`${this.calidadUrl}/programas/${id}`, form)
      : this.http.post<ApiResponse<ProgramaCalidad>>(`${this.calidadUrl}/programas`, form);
  }

  descargarPrograma(urlArchivo: string): Observable<Blob> {
    const origen = new URL(API_CONFIG.BASE_URL).origin;
    return this.http.get(`${origen}${urlArchivo}`, { responseType: 'blob' });
  }

  publicarVersion(id: string): Observable<ApiResponse<VersionFormato>> {
    return this.http.post<ApiResponse<VersionFormato>>(
      `${this.calidadUrl}/versiones-formato/${id}/publicar`,
      {},
    );
  }

  listarProgramaciones(formatoId: string): Observable<ApiResponse<ProgramacionFormato[]>> {
    return this.http.get<ApiResponse<ProgramacionFormato[]>>(`${this.calidadUrl}/programaciones`, {
      params: { formato_id: formatoId },
    });
  }

  crearProgramacion(
    body: Omit<Partial<ProgramacionFormato>, 'dias'> & { dias: number[]; usuarioIds?: string[] },
  ): Observable<ApiResponse<ProgramacionFormato>> {
    return this.http.post<ApiResponse<ProgramacionFormato>>(
      `${this.calidadUrl}/programaciones`,
      body,
    );
  }

  actualizarProgramacion(
    id: string,
    body: Omit<Partial<ProgramacionFormato>, 'dias'> & { dias?: number[]; usuarioIds?: string[] },
  ): Observable<ApiResponse<ProgramacionFormato>> {
    return this.http.put<ApiResponse<ProgramacionFormato>>(
      `${this.calidadUrl}/programaciones/${id}`,
      body,
    );
  }

  programacionesPendientes(fecha: string): Observable<ApiResponse<ProgramacionFormato[]>> {
    return this.http.get<ApiResponse<ProgramacionFormato[]>>(
      `${this.calidadUrl}/programaciones/pendientes`,
      {
        params: { fecha },
      },
    );
  }

  inspectoresProgramacion(id: string): Observable<ApiResponse<AsignacionInspector[]>> {
    return this.http.get<ApiResponse<AsignacionInspector[]>>(`${this.calidadUrl}/programaciones/${id}/inspectores`);
  }

  inspectoresFormato(id: string): Observable<ApiResponse<AsignacionInspector[]>> {
    return this.http.get<ApiResponse<AsignacionInspector[]>>(`${this.calidadUrl}/formatos/${id}/inspectores`);
  }

  asignarInspectoresFormato(id: string, usuarioIds: string[]): Observable<ApiResponse<AsignacionInspector[]>> {
    return this.http.put<ApiResponse<AsignacionInspector[]>>(`${this.calidadUrl}/formatos/${id}/inspectores`, { usuarioIds });
  }

  asignarInspectoresProgramacion(id: string, usuarioIds: string[]): Observable<ApiResponse<AsignacionInspector[]>> {
    return this.http.put<ApiResponse<AsignacionInspector[]>>(`${this.calidadUrl}/programaciones/${id}/inspectores`, { usuarioIds });
  }

  formatosOperativos(): Observable<ApiResponse<FormatoCalidad[]>> {
    return this.http.get<ApiResponse<FormatoCalidad[]>>(`${this.calidadUrl}/formatos-operativos`);
  }

  obtenerLugaresFormato(id: string): Observable<ApiResponse<ConfiguracionLugaresFormato>> {
    return this.http.get<ApiResponse<ConfiguracionLugaresFormato>>(
      `${this.calidadUrl}/formatos/${id}/lugares`,
    );
  }

  guardarLugaresFormato(
    id: string,
    lugarIds: string[],
  ): Observable<ApiResponse<{ formatoId: string; lugarIds: string[]; cantidadAsignada: number }>> {
    return this.http.put<
      ApiResponse<{ formatoId: string; lugarIds: string[]; cantidadAsignada: number }>
    >(`${this.calidadUrl}/formatos/${id}/lugares`, { lugarIds });
  }

  lugaresOperativosFormato(id: string): Observable<ApiResponse<CategoriaLugarFormato[]>> {
    return this.http.get<ApiResponse<CategoriaLugarFormato[]>>(
      `${this.calidadUrl}/formatos/${id}/lugares-operativos`,
    );
  }

  listarInspecciones(): Observable<ApiResponse<InspeccionCalidad[]>> {
    return this.http.get<ApiResponse<InspeccionCalidad[]>>(`${this.calidadUrl}/inspecciones`);
  }

  listarCategoriasLugar(soloActivos = false): Observable<ApiResponse<CategoriaLugarInspeccion[]>> {
    return this.http.get<ApiResponse<CategoriaLugarInspeccion[]>>(
      `${this.calidadUrl}/categorias-lugar-inspeccion`,
      { params: soloActivos ? { solo_activos: true } : {} },
    );
  }

  crearCategoriaLugar(nombre: string): Observable<ApiResponse<CategoriaLugarInspeccion>> {
    return this.http.post<ApiResponse<CategoriaLugarInspeccion>>(
      `${this.calidadUrl}/categorias-lugar-inspeccion`,
      { nombre },
    );
  }

  actualizarCategoriaLugar(
    id: string,
    body: Partial<Pick<CategoriaLugarInspeccion, 'nombre' | 'estado'>>,
  ): Observable<ApiResponse<CategoriaLugarInspeccion>> {
    return this.http.put<ApiResponse<CategoriaLugarInspeccion>>(
      `${this.calidadUrl}/categorias-lugar-inspeccion/${id}`,
      body,
    );
  }

  listarLugaresInspeccion(
    categoriaId?: string,
    soloActivos = false,
  ): Observable<ApiResponse<LugarInspeccion[]>> {
    const params: Record<string, string | boolean> = {};
    if (categoriaId) params['categoria_id'] = categoriaId;
    if (soloActivos) params['solo_activos'] = true;
    return this.http.get<ApiResponse<LugarInspeccion[]>>(`${this.calidadUrl}/lugares-inspeccion`, {
      params,
    });
  }

  crearLugarInspeccion(
    nombre: string,
    categoriaLugarInspeccionId: string,
  ): Observable<ApiResponse<LugarInspeccion>> {
    return this.http.post<ApiResponse<LugarInspeccion>>(`${this.calidadUrl}/lugares-inspeccion`, {
      nombre,
      categoriaLugarInspeccionId,
    });
  }

  actualizarLugarInspeccion(
    id: string,
    body: Partial<Pick<LugarInspeccion, 'nombre' | 'estado'>>,
  ): Observable<ApiResponse<LugarInspeccion>> {
    return this.http.put<ApiResponse<LugarInspeccion>>(
      `${this.calidadUrl}/lugares-inspeccion/${id}`,
      body,
    );
  }

  iniciarInspeccion(
    formatoCalidadId: string,
    lugarInspeccionId: string,
    programacionId?: string,
  ): Observable<ApiResponse<InspeccionCalidad>> {
    return this.http.post<ApiResponse<InspeccionCalidad>>(`${this.calidadUrl}/inspecciones`, {
      formatoCalidadId,
      lugarInspeccionId,
      ...(programacionId ? { programacionId } : {}),
    });
  }

  obtenerInspeccion(id: string): Observable<ApiResponse<InspeccionCalidad>> {
    return this.http.get<ApiResponse<InspeccionCalidad>>(
      `${this.calidadUrl}/inspecciones/${id}/completa`,
    );
  }

  guardarRespuestas(
    id: string,
    respuestas: unknown[],
  ): Observable<ApiResponse<RespuestaInspeccion[]>> {
    return this.http.post<ApiResponse<RespuestaInspeccion[]>>(
      `${this.calidadUrl}/inspecciones/${id}/respuestas`,
      { respuestas },
    );
  }

  guardarChecklist(id: string, respuestas: unknown[]): Observable<ApiResponse<unknown[]>> {
    return this.http.post<ApiResponse<unknown[]>>(
      `${this.calidadUrl}/inspecciones/${id}/respuestas-checklist`,
      { respuestas },
    );
  }

  cerrarInspeccion(id: string): Observable<ApiResponse<InspeccionCalidad>> {
    return this.http.post<ApiResponse<InspeccionCalidad>>(
      `${this.calidadUrl}/inspecciones/${id}/cerrar`,
      {},
    );
  }

  inspectoresDisponibles(): Observable<ApiResponse<UsuarioResumen[]>> {
    return this.http.get<ApiResponse<UsuarioResumen[]>>(
      `${this.calidadUrl}/inspecciones/inspectores-disponibles`,
    );
  }

  inspectoresInspeccion(id: string): Observable<ApiResponse<AsignacionInspector[]>> {
    return this.http.get<ApiResponse<AsignacionInspector[]>>(
      `${this.calidadUrl}/inspecciones/${id}/inspectores`,
    );
  }

  asignarInspectores(id: string, usuarioIds: string[]): Observable<ApiResponse<AsignacionInspector[]>> {
    return this.http.put<ApiResponse<AsignacionInspector[]>>(
      `${this.calidadUrl}/inspecciones/${id}/inspectores`,
      { usuarioIds },
    );
  }

  listarAcciones(
    soloPendientes = true,
    tareasPendientes = false,
  ): Observable<ApiResponse<AccionCorrectiva[]>> {
    return this.http.get<ApiResponse<AccionCorrectiva[]>>(
      `${this.calidadUrl}/acciones-correctivas`,
      {
        params: {
          solo_pendientes: soloPendientes,
          ...(tareasPendientes ? { tareas_pendientes: true } : {}),
        },
      },
    );
  }

  usuariosActivosTareas(): Observable<ApiResponse<UsuarioResumen[]>> {
    return this.http.get<ApiResponse<UsuarioResumen[]>>(
      `${this.calidadUrl}/tareas-accion-correctiva/usuarios-activos`,
    );
  }

  guardarTareaAccion(
    accionId: string,
    datos: {
      usuarioAsignadoId: string;
      fechaLimite: string;
      descripcion: string;
      documentacion?: string | null;
    },
  ): Observable<ApiResponse<TareaAccionCorrectiva>> {
    return this.http.put<ApiResponse<TareaAccionCorrectiva>>(
      `${this.calidadUrl}/acciones-correctivas/${accionId}/tarea`,
      datos,
    );
  }

  completarTareaAccion(accionId: string): Observable<ApiResponse<TareaAccionCorrectiva>> {
    return this.http.post<ApiResponse<TareaAccionCorrectiva>>(
      `${this.calidadUrl}/acciones-correctivas/${accionId}/tarea/completar`,
      {},
    );
  }

  listarCamposAccionAsignados(
    origen: 'parametros' | 'criterios-inspeccion',
    id: string,
  ): Observable<ApiResponse<AsignacionCampoAccion[]>> {
    return this.http.get<ApiResponse<AsignacionCampoAccion[]>>(
      `${this.calidadUrl}/${origen}/${id}/campos-accion`,
    );
  }

  guardarCamposAccionAsignados(
    origen: 'parametros' | 'criterios-inspeccion',
    id: string,
    campos: Array<
      Pick<AsignacionCampoAccion, 'campoAccionCorrectivaId' | 'orden' | 'obligatorioOverride'>
    >,
  ): Observable<ApiResponse<AsignacionCampoAccion[]>> {
    return this.http.put<ApiResponse<AsignacionCampoAccion[]>>(
      `${this.calidadUrl}/${origen}/${id}/campos-accion`,
      { campos },
    );
  }

  guardarCamposAdicionalesAccion(
    id: string,
    campos: Array<Pick<CampoAccionInstancia, 'id' | 'valorTexto'>>,
  ): Observable<ApiResponse<CampoAccionInstancia[]>> {
    return this.http.put<ApiResponse<CampoAccionInstancia[]>>(
      `${this.calidadUrl}/acciones-correctivas/${id}/campos-adicionales`,
      { campos },
    );
  }

  iniciarAccion(id: string): Observable<ApiResponse<AccionCorrectiva>> {
    return this.http.post<ApiResponse<AccionCorrectiva>>(
      `${this.calidadUrl}/acciones-correctivas/${id}/iniciar`,
      {},
    );
  }

  enviarAccionAprobacion(id: string): Observable<ApiResponse<AccionCorrectiva>> {
    return this.http.post<ApiResponse<AccionCorrectiva>>(
      `${this.calidadUrl}/acciones-correctivas/${id}/enviar-aprobacion`,
      {},
    );
  }

  agregarSeguimiento(id: string, body: unknown): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(
      `${this.calidadUrl}/acciones-correctivas/${id}/seguimientos`,
      body,
    );
  }

  subirEvidencia(
    id: string,
    archivo: File,
    descripcion?: string,
    tareaAccionCorrectivaId?: string,
  ): Observable<ApiResponse<EvidenciaAccion>> {
    const form = new FormData();
    form.append('archivo', archivo);
    if (descripcion) form.append('descripcion', descripcion);
    if (tareaAccionCorrectivaId) {
      form.append('tareaAccionCorrectivaId', tareaAccionCorrectivaId);
    }
    return this.http.post<ApiResponse<EvidenciaAccion>>(
      `${this.calidadUrl}/acciones-correctivas/${id}/evidencias`,
      form,
    );
  }

  cerrarAccion(id: string, observacionCierre?: string): Observable<ApiResponse<AccionCorrectiva>> {
    return this.http.post<ApiResponse<AccionCorrectiva>>(
      `${this.calidadUrl}/acciones-correctivas/${id}/cerrar`,
      {
        observacionCierre: observacionCierre || null,
      },
    );
  }

  listarAprobadoresAcciones(): Observable<ApiResponse<AprobadorAccionCorrectiva[]>> {
    return this.http.get<ApiResponse<AprobadorAccionCorrectiva[]>>(
      `${this.calidadUrl}/aprobadores-acciones-correctivas`,
    );
  }

  usuariosDisponiblesAprobacion(): Observable<ApiResponse<UsuarioResumen[]>> {
    return this.http.get<ApiResponse<UsuarioResumen[]>>(
      `${this.calidadUrl}/aprobadores-acciones-correctivas/usuarios-disponibles`,
    );
  }

  agregarAprobadorAcciones(usuarioId: string): Observable<ApiResponse<AprobadorAccionCorrectiva>> {
    return this.http.post<ApiResponse<AprobadorAccionCorrectiva>>(
      `${this.calidadUrl}/aprobadores-acciones-correctivas`,
      { usuarioId },
    );
  }

  retirarAprobadorAcciones(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(
      `${this.calidadUrl}/aprobadores-acciones-correctivas/${id}`,
    );
  }

  descargarEvidencia(url: string): Observable<Blob> {
    const origen = new URL(API_CONFIG.BASE_URL).origin;
    return this.http.get(`${origen}${url}`, { responseType: 'blob' });
  }

  listarReglas<T extends ReglaEntity>(recurso: RecursoReglas): Observable<ApiResponse<T[]>> {
    return this.http.get<ApiResponse<T[]>>(`${this.reglasUrl}/${recurso}`);
  }

  crearRegla<T extends ReglaEntity>(
    recurso: RecursoReglas,
    body: Partial<T>,
  ): Observable<ApiResponse<T>> {
    return this.http.post<ApiResponse<T>>(`${this.reglasUrl}/${recurso}`, body);
  }

  actualizarRegla<T extends ReglaEntity>(
    recurso: RecursoReglas,
    id: string,
    body: Partial<T>,
  ): Observable<ApiResponse<T>> {
    return this.http.put<ApiResponse<T>>(`${this.reglasUrl}/${recurso}/${id}`, body);
  }

  desactivarRegla<T extends ReglaEntity>(
    recurso: RecursoReglas,
    id: string,
  ): Observable<ApiResponse<T>> {
    return this.http.delete<ApiResponse<T>>(`${this.reglasUrl}/${recurso}/${id}`);
  }
}
