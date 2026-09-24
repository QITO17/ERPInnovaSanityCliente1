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
  tipoProducto?: 'MP' | 'INSUMO' | 'EMPAQUE' | 'PT';
}

export interface DetalleOrdenControlResumen {
  id: string;
  cantidad: number | string;
  productoTerminado: ProductoControl & { unidadMedida: UnidadControl };
}

export interface OrdenControlResumen {
  id: string;
  numero: string;
  fecha: string;
  estado: 'EN_PRODUCCION';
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
  unidadMedidaId: string;
  unidadMedida: UnidadControl;
  registrado: boolean;
}

export interface ConsumoMateriaPrima {
  productoId: string;
  producto: ProductoControl;
  cantidadConsumida: number;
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
  orden: {
    id: string;
    numero: string;
    fecha: string;
    estado: 'EN_PRODUCCION';
    observaciones: string | null;
    responsable: UsuarioControl;
    fechaSalidaMp: string;
    usuarioSalidaMp: UsuarioControl;
    movimientoSalida: {
      id: string;
      numeroDocumento: string;
      fecha: string;
    };
  };
  resultados: ResultadoProduccion[];
  consumosMp: ConsumoMateriaPrima[];
  mermas: MermaProduccion[];
  motivos: MotivoMerma[];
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
  formatos: FormatoCalidadProduccion[];
  productos: ProductoCalidadProduccion[];
  inspecciones: InspeccionProduccionResumen[];
}
