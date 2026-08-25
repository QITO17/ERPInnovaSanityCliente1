// ============================================================
// RECEPCIÓN
// ============================================================

export type EstadoRecepcion =
  | 'PENDIENTE'
  | 'RECIBIDA'
  | 'RECHAZADA'
  | 'ANULADA';

export interface Recepcion {
  id: string;

  numero: string;
  fechaRecepcion: string;

  proveedorId: string;
  bodegaId?: string | null;
  lugarAreaId?: string | null;

  estado: string;
  observaciones?: string | null;

  usuarioRecepcionId?: string | null;

  createdAt?: string;
  updatedAt?: string;

  // Relaciones GET /:id
  proveedor?: RecepcionProveedor;
  bodega?: RecepcionBodega;
  lugarArea?: RecepcionLugarArea;

  detalles?: DetalleRecepcion[];
  vehiculos?: RecepcionVehiculoRelacion[];

  verificacion?: VerificacionRecepcion;
  temperaturas?: TemperaturaRecepcion[];
  condicionAmbiental?: CondicionAmbientalRecepcion;
  resultado?: ResultadoRecepcion;
}


// ============================================================
// PROVEEDOR
// ============================================================

export interface RecepcionProveedor {
  id: string;
  razonSocial?: string;
  numeroDocumento?: string;
}


// ============================================================
// BODEGA
// ============================================================

export interface RecepcionBodega {
  id: string;
  codigo?: string;
  nombre?: string;
}


// ============================================================
// LUGAR / ÁREA
// ============================================================

export interface RecepcionLugarArea {
  id: string;
  codigo?: string;
  nombre?: string;
  tipo?: string;
}


// ============================================================
// VEHÍCULO
// ============================================================

export interface RecepcionVehiculoRelacion {
  id: string;
  recepcionId: string;
  vehiculoId: string;

  vehiculo?: RecepcionVehiculo;
}

export interface RecepcionVehiculo {
  id: string;
  codigo?: string;
  placa?: string;
  tipoVehiculo?: string;
}


// ============================================================
// PRODUCTO
// ============================================================

export interface RecepcionProducto {
  id: string;
  codigo?: string;
  nombre?: string;
}


// ============================================================
// UNIDAD DE MEDIDA
// ============================================================

export interface RecepcionUnidadMedida {
  id: string;
  codigo?: string;
  nombre?: string;
}


// ============================================================
// DETALLE DE RECEPCIÓN
// ============================================================

export interface DetalleRecepcion {
  id?: string;

  recepcionId?: string;

  productoId: string;

  unidadMedidaId: string;

  cantidad: number;

  lote?: string | null;

  fechaVencimiento?: string | null;

  observaciones?: string | null;

  // Relaciones
  producto?: RecepcionProducto;

  unidadMedida?: RecepcionUnidadMedida;
}


// ============================================================
// VERIFICACIÓN
// ============================================================

export interface VerificacionRecepcion {
  id?: string;

  recepcionId?: string;

  certificadoCalidad?: boolean | null;

  plagas?: boolean | null;

  rotuladoCorrecto?: boolean | null;

  condicionesEmbalaje?: boolean | null;

  aparienciaColorTextura?: boolean | null;

  empaqueEmbalaje?: boolean | null;

  olor?: boolean | null;

  createdAt?: string;
  updatedAt?: string;
}


// ============================================================
// TEMPERATURA
// ============================================================

export interface TemperaturaRecepcion {
  id?: string;

  recepcionId?: string;

  productoId: string;

  temperatura: number;

  hora?: string | null;

  observaciones?: string | null;

  producto?: RecepcionProducto;
}


// ============================================================
// CONDICIÓN AMBIENTAL
// ============================================================

export interface CondicionAmbientalRecepcion {
  id?: string;

  recepcionId?: string;

  temperatura?: number | null;

  desinfeccionRealizada?: boolean | null;

  productoDesinfeccion?: string | null;

  concentracionDesinfeccion?: string | null;

  observaciones?: string | null;
}


// ============================================================
// RESULTADO
// ============================================================

export type ResultadoRecepcionEstado =
  | 'ACEPTADO'
  | 'RECHAZADO'
  | 'ACEPTADO_CON_OBSERVACIONES'
  | string;

export interface ResultadoRecepcion {
  id?: string;

  recepcionId?: string;

  resultado: ResultadoRecepcionEstado;

  observaciones?: string | null;

  fechaDecision?: string | null;
}


// ============================================================
// CREAR RECEPCIÓN
// ============================================================

export interface CreateRecepcion {
  numero: string;
  fechaRecepcion: string;
  proveedorId: string;
  bodegaId?: string | null;
  lugarAreaId?: string | null;
  estado?: EstadoRecepcion;
  observaciones?: string | null;
  usuarioRecepcionId?: string | null;

  detalles?: CreateDetalleRecepcion[];
  verificacion?: CreateVerificacionRecepcion;
  temperaturas?: CreateTemperaturaRecepcion[];
  condicionAmbiental?: CreateCondicionAmbientalRecepcion;
  resultado?: CreateResultadoRecepcion;
}


// ============================================================
// ACTUALIZAR RECEPCIÓN
// ============================================================

export interface UpdateRecepcion {
  numero?: string;
  fechaRecepcion?: string;
  proveedorId?: string;
  bodegaId?: string | null;
  lugarAreaId?: string | null;
  estado?: EstadoRecepcion;
  observaciones?: string | null;
  usuarioRecepcionId?: string | null;

  detalles?: CreateDetalleRecepcion[];
  verificacion?: CreateVerificacionRecepcion;
  temperaturas?: CreateTemperaturaRecepcion[];
  condicionAmbiental?: CreateCondicionAmbientalRecepcion;
  resultado?: CreateResultadoRecepcion;
}


// ============================================================
// CREAR DETALLE
// ============================================================

export interface CreateDetalleRecepcion {
  recepcionId?: string;

  productoId: string;

  unidadMedidaId: string;

  cantidad: number;

  lote?: string | null;

  fechaVencimiento?: string | null;

  observaciones?: string | null;
}


// ============================================================
// VERIFICACIÓN
// ============================================================

export interface CreateVerificacionRecepcion {
  recepcionId?: string;

  certificadoCalidad?: boolean | null;

  plagas?: boolean | null;

  rotuladoCorrecto?: boolean | null;

  condicionesEmbalaje?: boolean | null;

  aparienciaColorTextura?: boolean | null;

  empaqueEmbalaje?: boolean | null;

  olor?: boolean | null;
}


// ============================================================
// TEMPERATURA
// ============================================================

export interface CreateTemperaturaRecepcion {
  recepcionId?: string;

  productoId: string;

  temperatura: number;

  hora?: string | null;

  observaciones?: string | null;
}


// ============================================================
// CONDICIÓN AMBIENTAL
// ============================================================

export interface CreateCondicionAmbientalRecepcion {
  recepcionId?: string;

  temperatura?: number | null;

  desinfeccionRealizada?: boolean | null;

  productoDesinfeccion?: string | null;

  concentracionDesinfeccion?: string | null;

  observaciones?: string | null;
}


// ============================================================
// RESULTADO
// ============================================================

export interface CreateResultadoRecepcion {
  recepcionId?: string;

  resultado: string;

  observaciones?: string | null;

  fechaDecision?: string | null;
}

export interface Proveedor {
  id: string;
  tipoDocumento: string;
  numeroDocumento: string;
  razonSocial: string;
  nombreComercial?: string;
  telefono?: string;
  email?: string;
  direccion?: string;
  ciudad?: string;
  estado: boolean;
}

export interface Bodega {
  id: string;
  codigo: string;
  nombre: string;
  tipo: string;
  descripcion?: string;
  direccion?: string;
  estado: boolean;
}

export interface LugarArea {
  id: string;
  codigo: string;
  nombre: string;
  tipo: string;
  descripcion?: string;
  estado: boolean;
}

export interface CategoriaProducto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  estado: boolean;
}

export interface UnidadMedida {
  id: string;
  codigo: string;
  nombre: string;
  abreviatura: string;
  descripcion?: string;
  estado: boolean;
}

export interface Producto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  categoriaProductoId: string;
  unidadMedidaId: string;
  estado: boolean;

  categoriaProducto?: CategoriaProducto;
  unidadMedida?: UnidadMedida;
}