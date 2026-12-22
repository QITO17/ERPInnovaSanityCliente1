export type EstadoRecepcion = 'EN_PROCESO' | 'TERMINADA' | 'RECHAZADA';
export type CampoVerificacion =
  | 'certificadoCalidad'
  | 'plagas'
  | 'rotuladoCorrecto'
  | 'condicionesEmbalaje'
  | 'aparienciaColorTextura'
  | 'empaqueEmbalaje'
  | 'olor';
export type DecisionAccionMejora = 'RECIBIR' | 'NO_RECIBIR';
export type ClasificacionMp = 'PERECEDERA' | 'NO_PERECEDERA';
export type TipoDocumentoInventario = 'EN' | 'SA' | 'AJ' | 'TR';
export type CondicionTermica = 'REFRIGERADO' | 'CONGELADO';
export type TipoProducto = 'MP' | 'INSUMO' | 'EMPAQUE' | 'PT' | 'SE';

export interface RecepcionProveedor {
  id: string;
  razonSocial?: string;
  nombreComercial?: string | null;
  numeroDocumento?: string;
}

export interface CategoriaProducto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  clasificacionMp: ClasificacionMp;
  requiereLote?: boolean;
  requiereFechaVencimiento?: boolean;
  requiereTemperatura?: boolean;
  estado: boolean;
}

export interface RecepcionUnidadMedida {
  id: string;
  codigo?: string;
  nombre?: string;
  simbolo?: string;
}

export interface CondicionTermicaConfigurada {
  id: string;
  codigo: CondicionTermica | string;
  nombre: string;
  temperaturaMinima: number | string | null;
  temperaturaMaxima: number | string | null;
  activo: boolean;
}

export interface RecepcionProducto {
  id: string;
  codigo?: string;
  nombre?: string;
  tipoProducto?: TipoProducto;
  categoriaProductoId?: string;
  unidadMedidaId?: string;
  condicionTermicaId?: string | null;
  categoriaProducto?: CategoriaProducto;
  unidadMedida?: RecepcionUnidadMedida;
  condicionTermica?: CondicionTermicaConfigurada | null;
}

export interface DetalleRecepcion {
  bodegaId: string;
  id: string;
  recepcionId: string;
  productoId: string;
  unidadMedidaId: string;
  cantidadSolicitada?: number | null;
  cantidadRecibida: number;
  costoUnitario?: number | null;
  fechaVencimiento?: string | null;
  loteProveedor?: string | null;
  observaciones?: string | null;
  producto?: RecepcionProducto;
  unidadMedida?: RecepcionUnidadMedida;
  createdAt?: string;
  updatedAt?: string;
}

export interface DetalleRecepcionPayload {
  bodegaId: string;
  productoId: string;
  unidadMedidaId: string;
  cantidadSolicitada?: number | null;
  cantidadRecibida: number;
  costoUnitario: number;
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

export interface VerificacionRecepcionPayload extends Omit<
  VerificacionRecepcion,
  'id' | 'recepcionId'
> {
  novedades?: Array<{
    control: CampoVerificacion;
    observacion: string;
  }>;
}

export interface AccionMejoraRecepcion {
  id: string;
  recepcionId: string;
  detalleRecepcionId?: string | null;
  origen: 'VERIFICACION' | 'TEMPERATURA';
  control: string;
  afectacion: 'RECEPCION_COMPLETA' | 'PRODUCTO';
  observacion: string;
  justificacion?: string | null;
  gestionadoPor?: string | null;
  gestor?: { id: string; nombre: string; usuario: string } | null;
  fechaGestion?: string | null;
  decision?: DecisionAccionMejora | null;
  estado: 'PENDIENTE' | 'GESTIONADA';
  detalleRecepcion?: DetalleRecepcion;
}

export interface AccionMejoraRecepcionPayload {
  observacion: string;
  decision: DecisionAccionMejora;
}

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
  marca?: string | null;
  modelo?: string | null;
}

export interface RecepcionVehiculo {
  id: string;
  recepcionId: string;
  vehiculoId?: string | null;
  placaSnapshot: string;
  tipoVehiculoSnapshot?: string | null;
  marcaSnapshot?: string | null;
  modeloSnapshot?: string | null;
  temperatura?: number | null;
  precinto?: string | null;
  guiaTransporte?: string | null;
  hora?: string | null;
  vehiculoConductorOk?: boolean | null;
  vehiculo?: RecepcionVehiculoCatalogo;
}

export interface RecepcionVehiculoPayload {
  vehiculoId?: string | null;
  placa?: string | null;
  tipoVehiculo?: string | null;
  marca?: string | null;
  modelo?: string | null;
  guardarEnMaestro?: boolean;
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
  detalleRecepcionId?: string | null;
  condicionTermica: CondicionTermica;
  temperatura: number;
  hora?: string | null;
  observaciones?: string | null;
  producto?: RecepcionProducto;
}

export interface TemperaturaRecepcionPayload {
  detalleRecepcionId?: string | null;
  temperatura: number;
  hora?: string | null;
  observaciones?: string | null;
}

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

export interface DocumentoRecepcion {
  id: string;
  nombreArchivo: string;
  tipoArchivo: string;
  createdAt: string;
}

export interface Recepcion {
  factura: string;
  id: string;
  numero: string;
  fechaRecepcion: string;
  proveedorId: string;
  bodegaId: string | null;
  lugarAreaId?: string | null;
  lugarArea?: { id: string; nombre: string; codigo?: string } | null;
  estado: EstadoRecepcion;
  tieneNovedades?: boolean;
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
  accionesMejora?: AccionMejoraRecepcion[];
  movimientosInventario?: MovimientoInventario[];
  documentos?: DocumentoRecepcion[];
}

export interface CrearRecepcionPayload {
  factura: string;
  fechaRecepcion: string;
  proveedorId: string;
  bodegaId: string | null;
  lugarAreaId?: string | null;
  observaciones?: string | null;
  detalles: DetalleRecepcionPayload[];
  verificacion?: VerificacionRecepcionPayload | null;
  condicionAmbiental?: CondicionAmbientalPayload | null;
}

export interface ActualizarRecepcionPayload {
  factura?: string;
  fechaRecepcion?: string;
  proveedorId?: string;
  bodegaId?: string | null;
  lugarAreaId?: string | null;
  observaciones?: string | null;
}

export interface Proveedor {
  id: string;
  tipoDocumento: string;
  numeroDocumento: string;
  razonSocial: string;
  nombreComercial?: string | null;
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
  tipoProducto?: TipoProducto;
  categoriaProductoId: string;
  unidadMedidaId: string;
  condicionTermicaId?: string | null;
  estado: boolean;
  categoriaProducto?: CategoriaProducto;
  unidadMedida?: UnidadMedida;
  condicionTermica?: CondicionTermicaConfigurada | null;
}

export interface Vehiculo {
  id: string;
  codigo: string;
  placa: string;
  tipoVehiculo: string;
  marca?: string | null;
  modelo?: string | null;
  proveedorId: string;
  estado: boolean;
}
