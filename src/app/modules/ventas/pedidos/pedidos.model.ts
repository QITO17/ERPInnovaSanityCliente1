export interface ClientePedido {
  id: string;
  tipoDocumento: string;
  numeroDocumento: string;
  razonSocial: string | null;
  nombreComercial: string | null;
  telefono?: string | null;
  direccion?: string | null;
  email?: string | null;
}

export interface LoteDisponible {
  lote: string | null;
  fechaVencimiento: string | null;
  bodegaId: string;
  bodega: string;
  disponible: number;
  unidad: string;
}

export interface ProductoDisponible {
  id: string;
  codigo: string;
  nombre: string;
  unidadMedidaId: string;
  unidad: string;
  stockDisponible: number;
  stockIndeterminado: boolean;
  lotes: LoteDisponible[];
}

export interface DetallePedido {
  id: string;
  productoId: string;
  cantidad: string;
  unidadMedidaId: string;
  producto: { id: string; codigo: string; nombre: string };
  unidadMedida: { id: string; simbolo: string; nombre: string };
}

export interface PedidoVenta {
  id: string;
  numero: string;
  fecha: string;
  estado: 'BORRADOR' | 'CONFIRMADO' | 'CANCELADO';
  clienteId: string;
  cliente: ClientePedido;
  observaciones: string | null;
  detalles: DetallePedido[];
  motivoCancelacion?: string | null;
}

export interface LineaCarrito {
  productoId: string;
  cantidad: number;
}
