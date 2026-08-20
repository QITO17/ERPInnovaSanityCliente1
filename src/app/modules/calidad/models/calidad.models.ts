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
  reglas?: ReglaCalidad[];
  categoriaElementoId?: string;
  categoria?: CategoriaElemento;
}

export interface TipoInspeccion extends MaestroCalidad {}
export interface UnidadMedida extends MaestroCalidad { simbolo: string; }
export interface ParametroCalidad extends MaestroCalidad {
  tipoCampoId: string;
  tipoCampo?: TipoCampo | null;
  reglas?: ReglaCalidad[];
}
export interface TipoCampo extends MaestroCalidad { permiteOpciones: boolean; permiteUnidad: boolean; }
export interface NivelSeveridad extends MaestroCalidad { orden: number; }
export interface TipoAccion extends MaestroCalidad {}
export interface LugarInspeccion extends MaestroCalidad {}
export interface CategoriaElemento extends MaestroCalidad { orden: number; elementos?: ElementoInspeccion[]; }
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
}

export type EstadoVersion = 'BORRADOR' | 'PUBLICADO' | 'OBSOLETO';

export interface FormatoCalidad extends EntidadBase {
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  tipoInspeccionId: string;
  tipoInspeccion?: TipoInspeccion;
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
}

export type TipoCondicion = 'RANGO' | 'VALOR_EXACTO' | 'LISTA' | 'OBLIGATORIO';
export type OperadorCondicion = 'IGUAL' | 'DIFERENTE' | 'MAYOR_QUE' | 'MAYOR_IGUAL' |
  'MENOR_QUE' | 'MENOR_IGUAL' | 'ENTRE' | 'FUERA_DE_RANGO' | 'EN_LISTA' |
  'NO_EN_LISTA' | 'VACIO' | 'NO_VACIO';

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
  'tipos-inspeccion' | 'unidades-medida' | 'parametros' | 'tipos-campo' |
  'niveles-severidad' | 'tipos-accion' | 'lugares-inspeccion' | 'formatos' |
  'versiones-formato' | 'secciones-formato' | 'campos-formato' | 'opciones-campo' |
  'categorias-elemento' | 'elementos-inspeccion' | 'criterios-inspeccion' |
  'acciones-criterio' | 'checklists-seccion';

export type RecursoReglas = 'reglas-calidad' | 'condiciones-regla' | 'acciones-regla';

export interface MaestroConfig {
  key: RecursoCalidad;
  titulo: string;
  camposExtra: ('simbolo' | 'unidadMedidaId' | 'permiteOpciones' | 'permiteUnidad' | 'orden' |
    'configuracionParametro' | 'categoriaElementoId')[];
}
