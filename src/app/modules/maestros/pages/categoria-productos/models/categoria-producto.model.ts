export type ClasificacionMp =
  | 'PERECEDERA'
  | 'NO_PERECEDERA';

export interface CategoriaProducto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  clasificacionMp?: ClasificacionMp | null;
  estado: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CrearCategoriaProductoDto {
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  clasificacionMp?: ClasificacionMp | null;
  estado?: boolean;
}

export type ActualizarCategoriaProductoDto =
  Partial<CrearCategoriaProductoDto>;
