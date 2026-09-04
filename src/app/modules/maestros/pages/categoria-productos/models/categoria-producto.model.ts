export type ClasificacionMp = 'PERECEDERA' | 'NO_PERECEDERA';

export interface CategoriaProducto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  clasificacionMp: ClasificacionMp;
  estado: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CrearCategoriaProductoDto {
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  clasificacionMp: ClasificacionMp;
  estado?: boolean;
}

export type ActualizarCategoriaProductoDto = Partial<CrearCategoriaProductoDto>;
