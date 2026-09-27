export interface Vehiculo {
  id: string;
  codigo: string;
  placa: string;
  tipoVehiculo: string;
  marca?: string;
  modelo?: string;
  capacidadKg?: number;

  proveedorId: string;

  proveedor?: {
    id: string;
    razonSocial: string;
    numeroDocumento: string;
  };

  descripcion?: string;
  estado: boolean;

  createdAt?: string;
  updatedAt?: string;
}

export interface CreateVehiculo {
  codigo: string;
  placa: string;
  tipoVehiculo: string;
  marca?: string;
  modelo?: string;
  capacidadKg?: number;

  proveedorId: string;

  descripcion?: string;
  estado?: boolean;
}

export interface UpdateVehiculo extends Partial<CreateVehiculo> {}
