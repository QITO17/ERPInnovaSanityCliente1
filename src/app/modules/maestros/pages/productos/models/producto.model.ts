import { ClasificacionMp } from '../../categoria-productos/models/categoria-producto.model';

export type TipoProducto = 'MP' | 'INSUMO' | 'EMPAQUE' | 'PT';

export interface CondicionTermica {
  id: string;
  codigo: 'REFRIGERADO' | 'CONGELADO' | string;
  nombre: string;
  temperaturaMinima: number | string | null;
  temperaturaMaxima: number | string | null;
  activo: boolean;
}

export interface CategoriaProducto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  clasificacionMp?: ClasificacionMp | null;
  estado: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Producto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  tipoProducto: TipoProducto;

  categoriaProductoId?: string;

  categoriaProducto?: CategoriaProducto;
  categoria?: CategoriaProducto;

  unidadMedida?: UnidadMedida | string;
  unidadMedidaId?: string;

  condicionTermicaId?: string | null;
  condicionTermica?: CondicionTermica | null;

  estado: boolean;

  createdAt?: string;
  updatedAt?: string;
}

export interface CreateProducto {
  nombre: string;
  descripcion?: string;
  tipoProducto: TipoProducto;

  categoriaProductoId: string;

  unidadMedidaId: string;
  unidadMedida?: UnidadMedida;
  condicionTermicaId?: string | null;
  estado: boolean;
}

export interface UnidadMedida {
  id: string;
  codigo: string;
  nombre: string;
  abreviatura?: string;
  estado: boolean;
}

export interface UpdateProducto {
  nombre?: string;
  descripcion?: string;
  tipoProducto?: TipoProducto;

  categoriaProductoId?: string;
  unidadMedidaId?: string;
  condicionTermicaId?: string | null;

  unidadMedida?: string;

  estado?: boolean;
}
