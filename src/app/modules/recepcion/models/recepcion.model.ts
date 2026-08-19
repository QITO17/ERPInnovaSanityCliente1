
// ============================================================
// RECEPCIÓN
// ============================================================
// temperaturaRecepcion
// temperaturaVehiculo
// temperaturaProducto
// unidadTemperatura

// export interface Recepcion {
//   id: string;
//   numeroRecepcion: string;
//   fecha: string;

//   proveedorId: string;
//   vehiculoId: string;
//   lugarAreaId: string;

//   lote: string;

//   horaRecepcion?: string;
//   observaciones?: string;

//   estado: boolean;

//   // Relaciones
//   proveedor?: RecepcionProveedor;
//   vehiculo?: RecepcionVehiculo;
//   lugarArea?: RecepcionLugarArea;

//   detalles?: DetalleRecepcion[];

//   verificacion?: VerificacionRecepcion;
//   controlCalidad?: ControlCalidadRecepcion;
//   temperaturas?: TemperaturaRecepcion[];
//   desinfeccion?: DesinfeccionRecepcion;

//   createdAt?: string;
//   updatedAt?: string;
// }
export interface Recepcion {
  id: string;
  numeroRecepcion: string;
  fecha: string;

  proveedorId: string;
  vehiculoId: string;
  lugarAreaId: string;

  lote: string;

  horaRecepcion?: string;
  observaciones?: string;

  estado: boolean;

  // Propiedades de Temperatura directas
  temperaturaRecepcion?: number;
  temperaturaVehiculo?: number;
  temperaturaProducto?: number;
  unidadTemperatura?: string;

  // Relaciones
  proveedor?: RecepcionProveedor;
  vehiculo?: RecepcionVehiculo;
  lugarArea?: RecepcionLugarArea;

  detalles?: DetalleRecepcion[];

  // Cambiado/Añadido para resolver 'verificacionRecepcion'
  verificacionRecepcion?: VerificacionRecepcion; 
  verificacion?: VerificacionRecepcion; // Conserva ambas si las usas de forma indistinta
  
  controlCalidad?: ControlCalidadRecepcion;
  temperaturas?: TemperaturaRecepcion[];
  desinfeccion?: DesinfeccionRecepcion;

  createdAt?: string;
  updatedAt?: string;
}


// ============================================================
// PROVEEDOR
// ============================================================

export interface RecepcionProveedor {
  id: string;
  razonSocial: string;
  numeroDocumento: string;
}


// ============================================================
// VEHÍCULO
// ============================================================

export interface RecepcionVehiculo {
  id: string;
  codigo: string;
  placa: string;
  tipoVehiculo?: string;
}


// ============================================================
// LUGAR / ÁREA
// ============================================================

export interface RecepcionLugarArea {
  id: string;
  codigo: string;
  nombre: string;
  tipo: string;
}


// ============================================================
// DETALLE DE RECEPCIÓN
// ============================================================

export interface DetalleRecepcion {
  id?: string;
  recepcionId?: string;

  tipoItem: 'PRODUCTO' | 'MATERIA_PRIMA';

  productoId?: string;
  materiaPrimaId?: string;

  cantidad: number;
  unidadMedida: string;

  lote?: string;
  observaciones?: string;

  producto?: RecepcionProducto;
  materiaPrima?: RecepcionMateriaPrima;
}


// ============================================================
// PRODUCTO
// ============================================================

export interface RecepcionProducto {
  id: string;
  codigo: string;
  nombre: string;
  unidadMedida?: string;
}


// ============================================================
// MATERIA PRIMA
// ============================================================

export interface RecepcionMateriaPrima {
  id: string;
  codigo: string;
  nombre: string;
  unidadMedida?: string;
}


// ============================================================
// VERIFICACIÓN DE RECEPCIÓN
// ============================================================

export interface VerificacionRecepcion {
  id?: string;
  recepcionId?: string;

  empaqueIntegro?: boolean;
  productoIdentificado?: boolean;
  loteVerificado?: boolean;
  fechaVencimientoVerificada?: boolean;
  cantidadVerificada?: boolean;

  condicionesTransporteAdecuadas?: boolean;
  condicionesHigienicasAdecuadas?: boolean;

  documentacionConforme?: boolean;

  observaciones?: string;
}


// ============================================================
// CONTROL DE CALIDAD
// ============================================================

export interface ControlCalidadRecepcion {
  id?: string;
  recepcionId?: string;

  cumpleCondicionesCalidad?: boolean;

  aparienciaConforme?: boolean;
  olorConforme?: boolean;
  colorConforme?: boolean;
  texturaConforme?: boolean;

  contaminacionVisible?: boolean;
  plagas?: boolean;

  observaciones?: string;
}


// ============================================================
// TEMPERATURA
// ============================================================

export interface TemperaturaRecepcion {
  id?: string;
  recepcionId?: string;

  tipoProducto?: string;

  temperatura: number;
  unidadTemperatura: string;

  fechaHora?: string;
  observaciones?: string;
}


// ============================================================
// DESINFECCIÓN
// ============================================================

export interface DesinfeccionRecepcion {
  id?: string;
  recepcionId?: string;

  realizada?: boolean;

  metodo?: string;
  productoUtilizado?: string;
  concentracion?: string;
  tiempoContacto?: string;

  observaciones?: string;
}


// ============================================================
// CREAR RECEPCIÓN
// ============================================================

export interface CreateRecepcion {
  numeroRecepcion: string;
  fecha: string;

  proveedorId: string;
  vehiculoId: string;
  lugarAreaId: string;

  lote: string;

  horaRecepcion?: string;
  observaciones?: string;

  estado: boolean;

  detalles: CreateDetalleRecepcion[];

  verificacion?: CreateVerificacionRecepcion;

  controlCalidad?: CreateControlCalidadRecepcion;

  temperaturas?: CreateTemperaturaRecepcion[];

  desinfeccion?: CreateDesinfeccionRecepcion;
}


// ============================================================
// CREAR DETALLE
// ============================================================

export interface CreateDetalleRecepcion {
  tipoItem: 'PRODUCTO' | 'MATERIA_PRIMA';

  productoId?: string;
  materiaPrimaId?: string;

  cantidad: number;
  unidadMedida: string;

  lote?: string;
  observaciones?: string;
}


// ============================================================
// CREAR VERIFICACIÓN
// ============================================================

export interface CreateVerificacionRecepcion {
  empaqueIntegro?: boolean;
  productoIdentificado?: boolean;
  loteVerificado?: boolean;
  fechaVencimientoVerificada?: boolean;
  cantidadVerificada?: boolean;

  condicionesTransporteAdecuadas?: boolean;
  condicionesHigienicasAdecuadas?: boolean;

  documentacionConforme?: boolean;

  observaciones?: string;
}


// ============================================================
// CREAR CONTROL DE CALIDAD
// ============================================================

export interface CreateControlCalidadRecepcion {
  cumpleCondicionesCalidad?: boolean;

  aparienciaConforme?: boolean;
  olorConforme?: boolean;
  colorConforme?: boolean;
  texturaConforme?: boolean;

  contaminacionVisible?: boolean;
  plagas?: boolean;

  observaciones?: string;
}


// ============================================================
// CREAR TEMPERATURA
// ============================================================

export interface CreateTemperaturaRecepcion {
  tipoProducto?: string;

  temperatura: number;
  unidadTemperatura: string;

  fechaHora?: string;
  observaciones?: string;
}


// ============================================================
// CREAR DESINFECCIÓN
// ============================================================

export interface CreateDesinfeccionRecepcion {
  realizada?: boolean;

  metodo?: string;
  productoUtilizado?: string;
  concentracion?: string;
  tiempoContacto?: string;

  observaciones?: string;
}


// ============================================================
// ACTUALIZAR RECEPCIÓN
// ============================================================

export interface UpdateRecepcion {
  numeroRecepcion?: string;
  fecha?: string;

  proveedorId?: string;
  vehiculoId?: string;
  lugarAreaId?: string;

  lote?: string;

  horaRecepcion?: string;
  observaciones?: string;

  estado?: boolean;

  detalles?: CreateDetalleRecepcion[];

  verificacion?: CreateVerificacionRecepcion;

  controlCalidad?: CreateControlCalidadRecepcion;

  temperaturas?: CreateTemperaturaRecepcion[];

  desinfeccion?: CreateDesinfeccionRecepcion;
}

