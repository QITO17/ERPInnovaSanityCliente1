export interface UnidadOrdenProduccion {
  id: string;
  codigo: string;
  nombre: string;
  simbolo: string;
}

export interface ProductoTerminadoOrden {
  tipoProducto?: 'PT' | 'SE';
  id: string;
  codigo: string;
  nombre: string;
  unidadMedida: UnidadOrdenProduccion;
  tieneFormula: boolean;
}

export interface DetalleOrdenProduccion {
  id: string;
  productoTerminadoId: string;
  cantidad: number | string;
  productoTerminado: ProductoTerminadoOrden;
}

export interface BodegaSimulacion {
  id: string;
  codigo: string;
  nombre: string;
}

export interface ProductoLoteSimulacion {
  id: string;
  codigo: string;
  nombre: string;
  condicionTermica?: { id: string; codigo: string; nombre: string } | null;
}

export interface LoteSimulacion {
  id: string;
  productoId: string;
  lote?: string | null;
  bodegaId: string;
  fechaVencimiento?: string | null;
  saldoDisponible: number | string;
  cantidad: number | string;
  esSugerenciaFefo: boolean;
  seleccionManual: boolean;
  producto: ProductoLoteSimulacion;
  bodega: BodegaSimulacion;
}

export interface DetalleSimulacion {
  id: string;
  productoId?: string | null;
  familiaMpCarnicaId?: string | null;
  cantidadRequerida: number | string;
  cantidadDisponible: number | string;
  cantidadFaltante: number | string;
  estado: 'OK' | 'ADVERTENCIA' | 'CRITICA';
  advertencias: string[];
  producto?: { id: string; codigo: string; nombre: string } | null;
  familiaMpCarnica?: { id: string; nombre: string } | null;
  unidadMedida: UnidadOrdenProduccion;
  lotes: LoteSimulacion[];
}

export interface SimulacionOrdenProduccion {
  id: string;
  fechaSimulacion: string;
  detalles: DetalleSimulacion[];
}

export interface OrdenProduccion {
  tipoOrden?: 'OP' | 'OS';
  id: string;
  numero: string;
  fecha: string;
  estado:
    'BORRADOR' | 'SIMULADA' | 'LISTA_PRODUCCION' | 'EN_PRODUCCION' | 'CANCELADA' | 'FINALIZADA';
  observaciones?: string | null;
  usuario?: { id: string; nombre: string; correo?: string };
  movimientoSalidaId?: string | null;
  resumenMp?: Array<{
    productoId: string;
    codigo: string;
    nombre: string;
    unidadMedidaId: string;
    unidad: string;
    enviadoInicial: number;
    adicional: number;
    devuelto: number;
    disponiblePep: number;
  }>;
  movimientosSalida?: Array<{
    id: string;
    numeroDocumento: string;
    fecha: string;
    bodega?: { nombre: string };
  }>;
  fechaSalidaMp?: string | null;
  usuarioSalidaMpId?: string | null;
  usuarioSalidaMp?: { id: string; nombre: string; correo?: string } | null;
  fechaCancelacion?: string | null;
  usuarioCancelacionId?: string | null;
  usuarioCancelacion?: { id: string; nombre: string; correo?: string } | null;
  motivoCancelacion?: string | null;
  movimientoSalida?: {
    id: string;
    numeroDocumento: string;
    fecha: string;
    estado: string;
    observaciones?: string | null;
  } | null;
  detalles: DetalleOrdenProduccion[];
  simulacion?: SimulacionOrdenProduccion | null;
}

export interface DetalleEditorOrden {
  producto: ProductoTerminadoOrden;
  cantidad: number;
}

export interface GuardarOrdenPayload {
  tipoOrden?: 'OP' | 'OS';
  observaciones: string | null;
  detalles: Array<{ productoTerminadoId: string; cantidad: number }>;
}

export interface LoteDisponible {
  productoId: string;
  productoCodigo: string;
  productoNombre: string;
  lote?: string | null;
  bodegaId: string;
  bodegaCodigo: string;
  bodegaNombre: string;
  fechaVencimiento?: string | null;
  saldo: number | string;
}

export interface CambiarLotePayload {
  lote: string | null;
  bodegaId: string;
  fechaVencimiento: string | null;
}
