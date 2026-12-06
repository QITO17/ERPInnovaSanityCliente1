export interface UnidadControl {
  id: string;
  codigo: string;
  nombre: string;
  simbolo: string;
}

export interface UsuarioControl {
  id: string;
  nombre: string;
  correo?: string;
}

export interface ProductoControl {
  id: string;
  codigo: string;
  nombre: string;
  tipoProducto?: 'MP' | 'INSUMO' | 'EMPAQUE' | 'PT' | 'SE';
}

export interface DetalleOrdenControlResumen {
  id: string;
  cantidad: number | string;
  productoTerminado: ProductoControl & { unidadMedida: UnidadControl };
}

export interface OrdenControlResumen {
  estadoCalidad?: EstadoCalidadOrden;
  tipoOrden?: 'OP' | 'OS';
  id: string;
  numero: string;
  fecha: string;
  estado: 'LISTA_PRODUCCION' | 'EN_PRODUCCION' | 'FINALIZADA';
  fechaSalidaMp: string;
  usuario: UsuarioControl;
  detalles: DetalleOrdenControlResumen[];
}

export interface ResultadoProduccion {
  id: string | null;
  productoTerminadoId: string;
  productoTerminado: ProductoControl;
  cantidadPlaneada: number;
  cantidadProducida: number;
  diferencia: number;
  desviacionPorcentaje: number;
  unidadMedidaId: string;
  unidadMedida: UnidadControl;
  registrado: boolean;
  lotePt: string | null;
  fechaVencimientoSugerida: string | null;
  fechaVencimientoFinal: string | null;
  bodegaDestinoId: string | null;
  bodegaDestino: BodegaCierre | null;
}

export interface BodegaCierre {
  esBodegaSeDefault?: boolean;
  id: string;
  codigo: string;
  nombre: string;
  estado: boolean;
  esBodegaPtDefault: boolean;
}

export interface ConsumoMateriaPrima {
  productoId: string;
  producto: ProductoControl;
  cantidadConsumida: number;
  enviadoPep?: number;
  adicionalMp?: number;
  devueltoMp?: number;
  consumoTeorico?: number;
  mermaMp?: number;
  saldoEstimadoPep?: number;
  unidadMedidaId: string;
  unidadMedida: UnidadControl;
}

export interface MotivoMerma {
  id: string;
  codigo: string;
  nombre: string;
  activo: boolean;
}

export interface IndicadoresMerma {
  consumidoOt?: number;
  planeado?: number;
  producido?: number;
  mermaAcumulada: number;
  aprovechado?: number;
  porcentajeMerma: number;
  porcentajeAprovechamiento?: number;
}

export interface MermaProduccion {
  id: string;
  tipoMerma: 'MP' | 'PT';
  productoId: string;
  producto: ProductoControl;
  cantidad: number | string;
  unidadMedidaId: string;
  unidadMedida: UnidadControl;
  motivoMermaId: string;
  motivo: MotivoMerma;
  observacion: string | null;
  usuario: UsuarioControl;
  fecha: string;
  indicadores: IndicadoresMerma;
}

export interface DetalleControlProduccion {
  estadoCalidad?: EstadoCalidadOrden;
  advertenciasPep?: Array<{
    producto: string;
    requerido: number;
    disponible: number;
    consumido: number;
    faltante: number;
    unidad: string;
  }>;
  orden: {
    tipoOrden?: 'OP' | 'OS';
    id: string;
    numero: string;
    fecha: string;
    estado: 'LISTA_PRODUCCION' | 'EN_PRODUCCION' | 'FINALIZADA';
    produccionParcial: boolean;
    fechaInicio: string | null;
    usuarioInicio: UsuarioControl | null;
    movimientoPep: { id: string; numeroDocumento: string } | null;
    observaciones: string | null;
    responsable: UsuarioControl;
    fechaSalidaMp: string;
    movimientosSalida?: Array<{ id: string; numeroDocumento: string; fecha: string }>;
    usuarioSalidaMp: UsuarioControl;
    movimientoSalida: {
      id: string;
      numeroDocumento: string;
      fecha: string;
    };
    fechaFinalizacion: string | null;
    usuarioFinalizacion: UsuarioControl | null;
    movimientoEntrada: {
      id: string;
      numeroDocumento: string;
      fecha: string;
      bodega: BodegaCierre;
      usuario: UsuarioControl;
    } | null;
  };
  parciales: Array<{
    id: string;
    fecha: string;
    productoTerminado: ProductoControl;
    lote: string;
    cantidad: number;
    unidadMedida: UnidadControl;
    usuario: UsuarioControl;
    movimientoSalida: { id: string; numeroDocumento: string } | null;
    movimientoEntrada: { id: string; numeroDocumento: string };
  }>;
  resultados: ResultadoProduccion[];
  consumosMp: ConsumoMateriaPrima[];
  mermas: MermaProduccion[];
  motivos: MotivoMerma[];
}

export interface PreparacionCierreProduccion {
  tipoOrden?: 'OP' | 'OS';
  produccionParcial: boolean;
  ordenId: string;
  numero: string;
  fechaVencimientoSugerida: string | null;
  bodegaDefault: BodegaCierre;
  bodegas: BodegaCierre[];
  resultados: Array<{
    id: string;
    productoTerminadoId: string;
    productoTerminado: ProductoControl;
    cantidadPlaneada: number;
    cantidadProducida: number;
    mermaPt: number;
    cantidadEntrada: number;
    unidadMedidaId: string;
    unidadMedida: UnidadControl;
    lotePt: string;
    fechaVencimientoSugerida: string | null;
    fechaVencimientoFinal: string | null;
  }>;
}

export interface CerrarProduccionPayload {
  bodegaId: string;
  resultados: Array<{
    resultadoProduccionId: string;
    fechaVencimientoFinal: string;
  }>;
}

export interface GuardarResultadosPayload {
  resultados: Array<{
    productoTerminadoId: string;
    cantidadProducida: number;
  }>;
}

export interface GuardarMermaPayload {
  tipoMerma: 'MP' | 'PT';
  productoId: string;
  cantidad: number;
  motivoMermaId: string;
  observacion: string | null;
}

export interface FormatoCalidadProduccion {
  id: string;
  codigo: string;
  nombre: string;
  versionPublicada: { id: string; numeroVersion: number };
  cantidadInspecciones: number;
  estadoEjecucion: 'PENDIENTE' | 'EN_PROCESO' | 'COMPLETADA';
}

export interface ProductoCalidadProduccion extends ProductoControl {
  unidadMedida?: UnidadControl;
  lotes: Array<{ lote: string; fechaVencimiento?: string | null }>;
}

export interface InspeccionProduccionResumen {
  id: string;
  estado: string;
  fechaInspeccion: string;
  fechaInicio: string;
  lote?: string | null;
  fechaVencimiento?: string | null;
  resultado?: 'CUMPLE' | 'NO_CUMPLE' | null;
  iniciador?: UsuarioControl;
  producto?: ProductoControl | null;
  version?: {
    numeroVersion: number;
    formato?: { id: string; codigo: string; nombre: string };
  };
}

export interface ContextoCalidadProduccion {
  estadoCalidad: EstadoCalidadOrden;
  solicitudes: SolicitudCalidadProduccion[];
  formatos: FormatoCalidadProduccion[];
  productos: ProductoCalidadProduccion[];
  inspecciones: InspeccionProduccionResumen[];
}

export interface EstadoCalidadOrden {
  estado: 'PENDIENTE' | 'SOLICITADA' | 'EN_REVISION' | 'LIBERADA' | 'NO_REQUIERE';
  etiqueta: string;
  liberada: boolean;
  solicitudesPendientes: number;
  inspeccionesAbiertas: number;
  formatosPendientes: Array<{ id: string; codigo: string; nombre: string }>;
}
export interface SolicitudCalidadProduccion {
  id: string;
  ordenProduccionId: string;
  formatoCalidadId: string;
  productoId: string | null;
  fechaSolicitud: string;
  inspeccionId: string | null;
  orden?: { id: string; numero: string; tipoOrden: 'OP' | 'OS'; estado: string };
  formato?: { id: string; codigo: string; nombre: string };
  producto?: ProductoControl | null;
  solicitante?: UsuarioControl;
  inspeccion?: { id: string; estado: string; fechaInicio: string; fechaCierre: string | null };
}
