export type EstadoRecepcion = 'EN_PROCESO' | 'TERMINADA';
export type ClasificacionMp = 'PERECEDERA' | 'NO_PERECEDERA';
export type TipoDocumentoInventario = 'EN' | 'SA' | 'AJ' | 'TR';
export type CondicionTermica = 'REFRIGERADO' | 'CONGELADO';

export interface RecepcionProveedor {
  id: string;
  razonSocial?: string;
  numeroDocumento?: string;
}

export interface CategoriaProducto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  clasificacionMp: ClasificacionMp;
  estado: boolean;
}

export interface RecepcionUnidadMedida {
  id: string;
  codigo?: string;
  nombre?: string;
  simbolo?: string;
}

export interface RecepcionProducto {
  id: string;
  codigo?: string;
  nombre?: string;
  categoriaProductoId?: string;
  unidadMedidaId?: string;
  categoriaProducto?: CategoriaProducto;
  unidadMedida?: RecepcionUnidadMedida;
}

export interface DetalleRecepcion {
  id: string;
  recepcionId: string;
  productoId: string;
  unidadMedidaId: string;
  cantidadSolicitada?: number | null;
  cantidadRecibida: number;
  fechaVencimiento?: string | null;
  loteProveedor?: string | null;
  observaciones?: string | null;
  producto?: RecepcionProducto;
  unidadMedida?: RecepcionUnidadMedida;
  createdAt?: string;
  updatedAt?: string;
}

export interface DetalleRecepcionPayload {
  productoId: string;
  unidadMedidaId: string;
  cantidadSolicitada?: number | null;
  cantidadRecibida: number;
  fechaVencimiento?: string | null;
  loteProveedor?: string | null;
  observaciones?: string | null;
}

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
}

export type VerificacionRecepcionPayload = Omit<VerificacionRecepcion, 'id' | 'recepcionId'>;

export interface CondicionAmbientalRecepcion {
  id?: string;
  recepcionId?: string;
  temperatura?: number | null;
  desinfeccionRealizada?: boolean | null;
  productoDesinfeccion?: string | null;
  concentracionDesinfeccion?: string | null;
  observaciones?: string | null;
}

export type CondicionAmbientalPayload = Omit<CondicionAmbientalRecepcion, 'id' | 'recepcionId'>;

export interface RecepcionVehiculoCatalogo {
  id: string;
  codigo?: string;
  placa?: string;
  tipoVehiculo?: string;
}

export interface RecepcionVehiculo {
  id: string;
  recepcionId: string;
  vehiculoId: string;
  temperatura?: number | null;
  precinto?: string | null;
  guiaTransporte?: string | null;
  hora?: string | null;
  vehiculoConductorOk?: boolean | null;
  vehiculo?: RecepcionVehiculoCatalogo;
}

export type RecepcionVehiculoPayload = Omit<RecepcionVehiculo, 'id' | 'recepcionId' | 'vehiculo'>;

export interface TemperaturaRecepcion {
  id: string;
  recepcionId: string;
  productoId: string;
  condicionTermica: CondicionTermica;
  temperatura: number;
  hora?: string | null;
  observaciones?: string | null;
  producto?: RecepcionProducto;
}

export type TemperaturaRecepcionPayload = Omit<
  TemperaturaRecepcion,
  'id' | 'recepcionId' | 'producto'
>;

export interface ResultadoRecepcion {
  id?: string;
  recepcionId?: string;
  resultado: string;
  observaciones?: string | null;
  fechaDecision?: string | null;
}

export type ResultadoRecepcionPayload = Omit<ResultadoRecepcion, 'id' | 'recepcionId'>;

export interface DetalleMovimientoInventario {
  id: string;
  productoId: string;
  unidadMedidaId: string;
  cantidad: number;
  lote?: string | null;
  loteProveedor?: string | null;
  fechaVencimiento?: string | null;
  costoUnitario?: number | null;
  costoTotal?: number | null;
  producto?: RecepcionProducto;
  unidadMedida?: RecepcionUnidadMedida;
}

export interface MovimientoInventario {
  id: string;
  tipoDocumento: TipoDocumentoInventario;
  numeroDocumento: string;
  fecha: string;
  bodegaId: string;
  estado: string;
  origen: string;
  origenId: string;
  usuarioId: string;
  observaciones?: string | null;
  detalles: DetalleMovimientoInventario[];
}

export interface Recepcion {
  id: string;
  numero: string;
  fechaRecepcion: string;
  proveedorId: string;
  bodegaId: string;
  lugarAreaId?: string | null;
  estado: EstadoRecepcion;
  observaciones?: string | null;
  usuarioRecepcionId?: string | null;
  createdAt: string;
  updatedAt: string;
  proveedor?: RecepcionProveedor;
  detalles: DetalleRecepcion[];
  vehiculos?: RecepcionVehiculo[];
  verificacion?: VerificacionRecepcion | null;
  temperaturas?: TemperaturaRecepcion[];
  condicionAmbiental?: CondicionAmbientalRecepcion | null;
  resultado?: ResultadoRecepcion | null;
  movimientoInventario?: MovimientoInventario | null;
}

export interface CrearRecepcionPayload {
  fechaRecepcion: string;
  proveedorId: string;
  bodegaId: string;
  lugarAreaId?: string | null;
  observaciones?: string | null;
  detalles: DetalleRecepcionPayload[];
  verificacion?: VerificacionRecepcionPayload | null;
  condicionAmbiental?: CondicionAmbientalPayload | null;
}

export interface ActualizarRecepcionPayload {
  fechaRecepcion?: string;
  proveedorId?: string;
  bodegaId?: string;
  lugarAreaId?: string | null;
  observaciones?: string | null;
}

export interface Proveedor {
  id: string;
  tipoDocumento: string;
  numeroDocumento: string;
  razonSocial: string;
  estado: boolean;
}

export interface Bodega {
  id: string;
  codigo: string;
  nombre: string;
  estado: boolean;
}

export interface LugarArea {
  id: string;
  codigo: string;
  nombre: string;
  estado: boolean;
}

export interface UnidadMedida {
  id: string;
  codigo: string;
  nombre: string;
  simbolo: string;
  estado: boolean;
}

export interface Producto {
  id: string;
  codigo: string;
  nombre: string;
  categoriaProductoId: string;
  unidadMedidaId: string;
  estado: boolean;
  categoriaProducto?: CategoriaProducto;
  unidadMedida?: UnidadMedida;
}

export interface Vehiculo {
  id: string;
  codigo: string;
  placa: string;
  tipoVehiculo: string;
  proveedorId: string;
  estado: boolean;
}
