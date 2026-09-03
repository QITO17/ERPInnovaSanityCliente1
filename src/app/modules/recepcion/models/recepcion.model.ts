export type TipoRecepcion = 'MATERIA_PRIMA' | 'FORANEO';
export type EstadoRecepcion = 'EN_PROCESO' | 'TERMINADA';
export type ClasificacionMp = 'PERECEDERA' | 'NO_PERECEDERA';
export type TipoMovimientoInventario = 'EN' | 'SA';
export type CondicionTermica = 'REFRIGERADO' | 'CONGELADO';

export interface RecepcionProveedor {
  id: string;
  razonSocial?: string;
  numeroDocumento?: string;
}

export interface RecepcionProducto {
  id: string;
  codigo?: string;
  nombre?: string;
  categoriaProductoId?: string;
  categoriaProducto?: CategoriaProducto;
}

export interface RecepcionUnidadMedida {
  id: string;
  codigo?: string;
  nombre?: string;
  simbolo?: string;
}

export interface RecepcionVehiculoCatalogo {
  id: string;
  codigo?: string;
  placa?: string;
  tipoVehiculo?: string;
}

export interface DetalleRecepcion {
  id: string;
  recepcionId: string;
  productoId: string;
  unidadMedidaId: string;
  cantidadSolicitada?: number | null;
  cantidadRecibida: number;
  fechaVencimiento?: string | null;
  loteProveedor: string;
  observaciones?: string | null;
  producto?: RecepcionProducto;
  unidadMedida?: RecepcionUnidadMedida;
  createdAt?: string;
  updatedAt?: string;
}

export interface CrearDetalleRecepcionDto {
  productoId: string;
  unidadMedidaId: string;
  cantidadSolicitada?: number | null;
  cantidadRecibida: number;
  fechaVencimiento?: string | null;
  loteProveedor: string;
  observaciones?: string | null;
}

export type DetalleRecepcionPayload = CrearDetalleRecepcionDto;

export interface DetalleMovimientoInventario {
  id: string;
  productoId: string;
  unidadMedidaId: string;
  cantidad: number;
  loteProveedor: string;
  fechaVencimiento?: string | null;
  producto?: RecepcionProducto;
  unidadMedida?: RecepcionUnidadMedida;
}

export interface MovimientoInventario {
  id: string;
  tipoMovimiento: TipoMovimientoInventario;
  fechaMovimiento: string;
  recepcionId?: string | null;
  bodegaId: string;
  usuarioId?: string | null;
  observaciones?: string | null;
  detalles: DetalleMovimientoInventario[];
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
  createdAt?: string;
  updatedAt?: string;
}

export interface VerificacionRecepcionPayload {
  certificadoCalidad?: boolean | null;
  plagas?: boolean | null;
  rotuladoCorrecto?: boolean | null;
  condicionesEmbalaje?: boolean | null;
  aparienciaColorTextura?: boolean | null;
  empaqueEmbalaje?: boolean | null;
  olor?: boolean | null;
}

export interface CondicionAmbientalRecepcion {
  id?: string;
  recepcionId?: string;
  sensorCava?: string | null;
  temperaturaCava?: number | null;
  desinfectanteArea?: string | null;
  observaciones?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CondicionAmbientalPayload {
  sensorCava?: string | null;
  temperaturaCava?: number | null;
  desinfectanteArea?: string | null;
  observaciones?: string | null;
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
  createdAt?: string;
  updatedAt?: string;
}

export interface RecepcionVehiculoPayload {
  vehiculoId: string;
  temperatura?: number | null;
  precinto?: string | null;
  guiaTransporte?: string | null;
  hora?: string | null;
  vehiculoConductorOk?: boolean | null;
}

export interface TemperaturaRecepcion {
  id: string;
  recepcionId: string;
  productoId: string;
  condicionTermica: CondicionTermica;
  temperatura: number;
  hora?: string | null;
  observaciones?: string | null;
  producto?: RecepcionProducto;
  createdAt?: string;
  updatedAt?: string;
}

export interface TemperaturaRecepcionPayload {
  productoId: string;
  condicionTermica: CondicionTermica;
  temperatura: number;
  hora?: string | null;
  observaciones?: string | null;
}

export interface VerificacionLimpiezaRecepcion {
  id?: string;
  recepcionId?: string;
  plataformaOk?: boolean | null;
  termometroOk?: boolean | null;
  pistolaAspersionOk?: boolean | null;
  presion?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface VerificacionLimpiezaPayload {
  plataformaOk?: boolean | null;
  termometroOk?: boolean | null;
  pistolaAspersionOk?: boolean | null;
  presion?: string | null;
}

export interface Recepcion {
  id: string;
  numero: string;
  tipoRecepcion: TipoRecepcion;
  fechaRecepcion: string;
  proveedorId: string;
  bodegaId: string;
  lugarAreaId?: string | null;
  lote?: string | null;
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
  verificacionLimpieza?: VerificacionLimpiezaRecepcion | null;
  movimientoInventario?: MovimientoInventario | null;
}

export interface CrearRecepcionDto {
  tipoRecepcion: TipoRecepcion;
  fechaRecepcion: string;
  proveedorId: string;
  bodegaId: string;
  lugarAreaId?: string | null;
  observaciones?: string | null;
  detalles: CrearDetalleRecepcionDto[];
  verificacion?: VerificacionRecepcionPayload | null;
  condicionAmbiental?: CondicionAmbientalPayload | null;
}

export type CrearRecepcionPayload = CrearRecepcionDto;

export interface ActualizarRecepcionPayload {
  tipoRecepcion?: TipoRecepcion;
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
  nombreComercial?: string;
  telefono?: string;
  email?: string;
  direccion?: string;
  ciudad?: string;
  estado: boolean;
}

export interface CategoriaProducto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  clasificacionMp?: ClasificacionMp | null;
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

export interface Vehiculo {
  id: string;
  codigo: string;
  placa: string;
  tipoVehiculo: string;
  marca?: string;
  modelo?: string;
  capacidadKg?: number;
  proveedorId: string;
  descripcion?: string;
  estado: boolean;
}
