export interface EntidadBase {
  id: string;
  estado: boolean;
}

export interface MaestroCalidad extends EntidadBase {
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  simbolo?: string;
  unidadMedidaId?: string | null;
  unidadMedida?: UnidadMedida | null;
  permiteOpciones?: boolean;
  permiteUnidad?: boolean;
  orden?: number;
  tipoCampoId?: string | null;
  tipoCampo?: TipoCampo | null;
  valorMinimo?: number | string | null;
  valorMaximo?: number | string | null;
  precisionDecimal?: number | null;
  esObligatorioDefault?: boolean;
  permiteObservacionDefault?: boolean;
  requiereEvidenciaDefault?: boolean;
  bloquearAlGuardarDefault?: boolean;
  obligatorio?: boolean;
  reglas?: ReglaCalidad[];
  categoriaElementoId?: string;
  categoria?: CategoriaElemento;
}

export interface TipoInspeccion extends MaestroCalidad {}
export interface UnidadMedida extends MaestroCalidad {
  simbolo: string;
}
export interface ParametroCalidad extends MaestroCalidad {
  tipoCampoId: string;
  tipoCampo?: TipoCampo | null;
  reglas?: ReglaCalidad[];
  camposAccion?: AsignacionCampoAccion[];
}
export interface TipoCampo extends MaestroCalidad {
  permiteOpciones: boolean;
  permiteUnidad: boolean;
}
export interface NivelSeveridad extends MaestroCalidad {
  orden: number;
}
export interface TipoAccion extends MaestroCalidad {}
export interface CategoriaLugarInspeccion extends EntidadBase {
  nombre: string;
  orden: number;
  lugares?: LugarInspeccion[];
}
export interface LugarInspeccion extends EntidadBase {
  nombre: string;
  orden: number;
  categoriaLugarInspeccionId: string;
  categoria?: CategoriaLugarInspeccion;
}
export interface LugarFormatoAsignable extends LugarInspeccion {
  asignado: boolean;
}
export interface CategoriaLugarFormato extends Omit<CategoriaLugarInspeccion, 'lugares'> {
  lugares: LugarFormatoAsignable[];
}
export interface ConfiguracionLugaresFormato {
  formato: Pick<FormatoCalidad, 'id' | 'codigo' | 'nombre'>;
  categorias: CategoriaLugarFormato[];
  cantidadAsignada: number;
}
export interface ProgramaCalidad extends EntidadBase {
  nombre: string;
  descripcion?: string | null;
  archivoPdf?: string | null;
  created_at?: string;
  updated_at?: string;
}
export interface CategoriaElemento extends MaestroCalidad {
  orden: number;
  elementos?: ElementoInspeccion[];
}
export interface ElementoInspeccion extends MaestroCalidad {
  categoriaElementoId: string;
  categoria?: CategoriaElemento;
  orden: number;
}
export interface AccionCriterio extends EntidadBase {
  criterioInspeccionId: string;
  tipoAccionId: string;
  orden: number;
  tipoAccion?: TipoAccion;
}
export interface CriterioInspeccion extends MaestroCalidad {
  pregunta: string;
  tipoCampoId: string;
  resultadoEsperado: string;
  permiteObservacion: boolean;
  requiereEvidencia: boolean;
  nivelSeveridadId: string;
  mensajeIncumplimiento?: string | null;
  tipoCampo?: TipoCampo;
  nivelSeveridad?: NivelSeveridad;
  acciones?: AccionCriterio[];
  tipoAccionIds?: string[];
  requiereObservacionIncumplimiento?: boolean;
}

export type EstadoVersion = 'BORRADOR' | 'PUBLICADO' | 'OBSOLETO';

export interface FormatoCalidad extends EntidadBase {
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  tipoInspeccionId: string;
  tipoInspeccion?: TipoInspeccion;
  programaId?: string | null;
  programa?: ProgramaCalidad | null;
  versiones?: VersionFormato[];
}

export interface VersionFormato {
  id: string;
  formatoCalidadId: string;
  numeroVersion: number;
  fechaVigenciaDesde: string;
  fechaVigenciaHasta?: string | null;
  estadoVersion: EstadoVersion;
  observaciones?: string | null;
  publicadoPor?: string | null;
  fechaPublicacion?: string | null;
  formato?: FormatoCalidad;
  secciones?: SeccionFormato[];
}

export interface SeccionFormato extends EntidadBase {
  versionFormatoId: string;
  nombre: string;
  descripcion?: string | null;
  orden: number;
  campos?: CampoFormato[];
  checklists?: ChecklistSeccion[];
}

export interface ElementoChecklist extends EntidadBase {
  checklistSeccionId: string;
  elementoInspeccionId: string;
  codigoSnapshot: string;
  nombreSnapshot: string;
  orden: number;
  elemento?: ElementoInspeccion;
}

export interface ChecklistSeccion extends EntidadBase {
  seccionFormatoId: string;
  criterioInspeccionId: string;
  nombre: string;
  descripcion?: string | null;
  orden: number;
  criterio?: CriterioInspeccion;
  elementos?: ElementoChecklist[];
  elementoIds?: string[];
  categoriaElementoId?: string | null;
}

export interface CampoFormato extends EntidadBase {
  seccionFormatoId: string;
  parametroCalidadId?: string | null;
  tipoCampoId: string;
  unidadMedidaId?: string | null;
  codigo: string;
  etiqueta: string;
  descripcion?: string | null;
  textoAyuda?: string | null;
  esObligatorio: boolean;
  orden: number;
  valorMinimo?: number | string | null;
  valorMaximo?: number | string | null;
  precisionDecimal?: number | null;
  permiteObservacion: boolean;
  requiereEvidencia: boolean;
  bloquearAlGuardar: boolean;
  parametro?: ParametroCalidad | null;
  tipoCampo?: TipoCampo;
  unidadMedida?: UnidadMedida | null;
  opciones?: OpcionCampo[];
  reglas?: ReglaCalidad[];
  esCalculado?: boolean;
  campoNumeradorId?: string | null;
  campoDenominadorId?: string | null;
  multiplicador?: number | string;
  campoNumerador?: CampoFormato | null;
  campoDenominador?: CampoFormato | null;
}

export interface OpcionCampo extends EntidadBase {
  campoFormatoId: string;
  valor: string;
  etiqueta: string;
  orden: number;
}

export interface ReglaCalidad extends EntidadBase {
  campoFormatoId?: string | null;
  parametroCalidadId: string;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  nivelSeveridadId?: string | null;
  mensajeIncumplimiento?: string | null;
  operadorLogico: 'AND' | 'OR';
  resultado: 'CUMPLE' | 'NO_CUMPLE';
  parametro?: ParametroCalidad;
  nivelSeveridad?: NivelSeveridad | null;
  condiciones?: CondicionRegla[];
  acciones?: AccionRegla[];
  requiereObservacionIncumplimiento?: boolean;
  camposAccion?: AsignacionCampoAccion[];
}

export interface CampoAccionCorrectiva extends MaestroCalidad {
  obligatorio: boolean;
  orden: number;
}

export interface AsignacionCampoAccion {
  id: string;
  campoAccionCorrectivaId: string;
  orden: number;
  obligatorioOverride?: boolean | null;
  campo?: CampoAccionCorrectiva;
}

export type TipoCondicion = 'RANGO' | 'VALOR_EXACTO' | 'LISTA' | 'OBLIGATORIO';
export type OperadorCondicion =
  | 'IGUAL'
  | 'DIFERENTE'
  | 'MAYOR_QUE'
  | 'MAYOR_IGUAL'
  | 'MENOR_QUE'
  | 'MENOR_IGUAL'
  | 'ENTRE'
  | 'FUERA_DE_RANGO'
  | 'EN_LISTA'
  | 'NO_EN_LISTA'
  | 'VACIO'
  | 'NO_VACIO';

export interface CondicionRegla extends EntidadBase {
  reglaCalidadId: string;
  tipoCondicion: TipoCondicion;
  operador: OperadorCondicion;
  valor1?: string | null;
  valor2?: string | null;
  valorJson?: unknown;
  orden: number;
}

export interface AccionRegla extends EntidadBase {
  reglaCalidadId: string;
  tipoAccionId: string;
  configuracion?: Record<string, unknown> | null;
  orden: number;
  tipoAccion?: TipoAccion;
}

export type RecursoCalidad =
  | 'tipos-inspeccion'
  | 'unidades-medida'
  | 'parametros'
  | 'tipos-campo'
  | 'niveles-severidad'
  | 'tipos-accion'
  | 'lugares-inspeccion'
  | 'formatos'
  | 'versiones-formato'
  | 'secciones-formato'
  | 'campos-formato'
  | 'opciones-campo'
  | 'categorias-elemento'
  | 'elementos-inspeccion'
  | 'criterios-inspeccion'
  | 'programas'
  | 'acciones-criterio'
  | 'checklists-seccion'
  | 'campos-accion-correctiva';

export type RecursoReglas = 'reglas-calidad' | 'condiciones-regla' | 'acciones-regla';

export interface MaestroConfig {
  key: RecursoCalidad;
  titulo: string;
  camposExtra: (
    | 'simbolo'
    | 'unidadMedidaId'
    | 'permiteOpciones'
    | 'permiteUnidad'
    | 'orden'
    | 'configuracionParametro'
    | 'categoriaElementoId'
    | 'obligatorio'
  )[];
}

export interface DiaProgramacion {
  id?: string;
  diaSemana: number;
}

export interface ProgramacionFormato {
  id: string;
  formatoCalidadId: string;
  fechaInicio: string;
  fechaFin?: string | null;
  horaProgramada?: string | null;
  activo: boolean;
  dias: DiaProgramacion[];
  formato?: FormatoCalidad;
  versionPublicada?: VersionFormato;
  inspeccion?: InspeccionCalidad | null;
  inspectoresAsignados?: AsignacionInspector[];
}

export type EstadoInspeccion =
  'BORRADOR' | 'EN_PROCESO' | 'PENDIENTE_ACCION' | 'CERRADA' | 'CERRADA_INCOMPLETA';

export interface UsuarioResumen {
  id: string;
  nombre: string;
  correo: string;
  estado?: boolean;
  rol?: { id: string; nombre: string };
}

export interface RespuestaInspeccion {
  id: string;
  campoFormatoId: string;
  valorTexto?: string | null;
  valorNumero?: number | string | null;
  valorBooleano?: boolean | null;
  valorFecha?: string | null;
  valorHora?: string | null;
  observacion?: string | null;
  bloqueada: boolean;
  campo?: CampoFormato;
}

export interface RespuestaChecklist {
  id: string;
  elementoChecklistId: string;
  resultado: 'CUMPLE' | 'NO_CUMPLE';
  cumple: boolean;
  observacion?: string | null;
  seleccion?: ElementoChecklist;
  criterio?: CriterioInspeccion;
}

export interface InspeccionCalidad {
  id: string;
  versionFormatoId: string;
  lugarInspeccionId?: string | null;
  estado: EstadoInspeccion;
  fechaInspeccion: string;
  fechaInicio: string;
  fechaCierre?: string | null;
  iniciador?: UsuarioResumen;
  lugarInspeccion?: LugarInspeccion;
  version?: VersionFormato;
  respuestas?: RespuestaInspeccion[];
  respuestasChecklist?: RespuestaChecklist[];
  desviaciones?: DesviacionCalidad[];
  vencida?: boolean;
  ordenProduccionId?: string | null;
  productoId?: string | null;
  lote?: string | null;
  fechaVencimiento?: string | null;
  ordenProduccion?: { id: string; numero: string; fecha: string } | null;
  producto?: { id: string; codigo: string; nombre: string; unidadMedida?: UnidadMedida } | null;
  resultado?: 'CUMPLE' | 'NO_CUMPLE' | null;
  asignacionesInspectores?: AsignacionInspector[];
}

export interface AsignacionInspector {
  id: string;
  inspeccionId: string;
  usuarioId: string;
  fechaAsignacion: string;
  inspector?: UsuarioResumen;
}

export interface DesviacionCalidad {
  id: string;
  estado: 'ABIERTA' | 'EN_TRATAMIENTO' | 'CERRADA';
  mensaje?: string | null;
  descripcion?: string | null;
  inspeccion?: InspeccionCalidad;
  regla?: ReglaCalidad;
  respuesta?: RespuestaInspeccion;
  respuestaChecklist?: RespuestaChecklist;
  accionesCorrectivas?: AccionCorrectiva[];
}

export interface RequisitosAccion {
  requiereObservacion: boolean;
  requiereEvidencia: boolean;
  requiereNuevaMedicion: boolean;
  bloqueaContinuidad: boolean;
  generaAlerta: boolean;
}

export interface SeguimientoAccion {
  id: string;
  tipoRegistro: 'NUEVA_MEDICION' | 'OBSERVACION' | 'AJUSTE' | 'VERIFICACION';
  descripcion?: string | null;
  valorNumero?: number | string | null;
  resultadoCumple?: boolean | null;
  fechaRegistro: string;
}

export interface EvidenciaAccion {
  id: string;
  nombreArchivo: string;
  tipoArchivo: string;
  urlArchivo: string;
  fechaCarga: string;
  tareaAccionCorrectivaId?: string | null;
}

export interface TareaAccionCorrectiva {
  id: string;
  accionCorrectivaId: string;
  usuarioAsignadoId: string;
  fechaLimite: string;
  descripcion: string;
  documentacion?: string | null;
  estado: 'PENDIENTE' | 'COMPLETADA';
  fechaCompletada?: string | null;
  usuarioAsignado?: UsuarioResumen;
  evidencias?: EvidenciaAccion[];
  vencida?: boolean;
  proximaVencer?: boolean;
}

export interface AccionCorrectiva {
  id: string;
  descripcion?: string | null;
  estado: 'PENDIENTE' | 'EN_PROCESO' | 'PENDIENTE_APROBACION' | 'CERRADA';
  fechaAsignacion?: string;
  fechaInicio?: string | null;
  fechaEnvioAprobacion?: string | null;
  fechaCierre?: string | null;
  observacionCierre?: string | null;
  tipoAccion?: TipoAccion;
  responsable?: UsuarioResumen;
  remitenteAprobacion?: UsuarioResumen;
  cerrador?: UsuarioResumen;
  seguimientos?: SeguimientoAccion[];
  evidencias?: EvidenciaAccion[];
  desviacion?: DesviacionCalidad;
  requisitos?: RequisitosAccion;
  puedeCerrar?: boolean;
  camposAdicionales?: CampoAccionInstancia[];
  tarea?: TareaAccionCorrectiva | null;
  contextoProduccion?: {
    ordenProduccionId: string | null;
    numeroOt: string | null;
    productoId: string | null;
    codigoProducto: string | null;
    nombreProducto: string | null;
    lote: string | null;
    fechaVencimiento: string | null;
  };
}

export interface CampoAccionInstancia {
  id: string;
  campoAccionCorrectivaId?: string | null;
  codigo: string;
  nombre: string;
  obligatorio: boolean;
  orden: number;
  valorTexto?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AprobadorAccionCorrectiva {
  id: string;
  usuarioId: string;
  estado: boolean;
  usuario?: UsuarioResumen;
  agregadoPorUsuario?: UsuarioResumen;
  created_at?: string;
}
