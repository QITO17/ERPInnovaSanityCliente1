export type TipoSolicitudMp = 'ADICIONAL' | 'DEVOLUCION';
export type EstadoSolicitudMp = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'ATENDIDA';

export interface LoteSolicitudMp {
  productoId: string;
  producto: string;
  productoCodigo: string;
  lote: string | null;
  fechaVencimiento: string | null;
  unidadMedidaId: string;
  unidad: string;
  disponible: number;
  bodegaOrigenId: string;
  bodegaOrigen: string;
  bodegaDestinoId: string;
  bodegaDestino: string;
}

export interface SolicitudMp {
  id: string;
  ordenProduccionId: string;
  tipo: TipoSolicitudMp;
  productoId: string;
  lote: string | null;
  fechaVencimiento: string | null;
  cantidad: number | string;
  motivo: string;
  estado: EstadoSolicitudMp;
  fechaSolicitud: string;
  fechaAprobacion: string | null;
  observacionResolucion: string | null;
  orden: { id: string; numero: string; estado: string };
  producto: { id: string; codigo: string; nombre: string };
  unidadMedida: { id: string; simbolo: string };
  bodegaOrigen: { id: string; nombre: string };
  bodegaDestino: { id: string; nombre: string };
  solicitante: { id: string; nombre: string };
  resolutor: { id: string; nombre: string } | null;
  movimientoSalida: { id: string; numeroDocumento: string } | null;
  movimientoEntrada: { id: string; numeroDocumento: string } | null;
}

export interface CrearSolicitudMp {
  idempotencia?: string;
  tipo: TipoSolicitudMp;
  productoId: string;
  lote: string | null;
  fechaVencimiento: string | null;
  cantidad: number;
  unidadMedidaId: string;
  bodegaOrigenId: string;
  bodegaDestinoId: string;
  motivo: string;
}
