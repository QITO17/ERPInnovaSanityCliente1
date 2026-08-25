export interface CategoriaProducto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  estado: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Producto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;

  categoriaProductoId: string;

  categoriaProducto?: CategoriaProducto;

  unidadMedida?: string;
  unidadMedidaId: string;

  estado: boolean;

  createdAt?: string;
  updatedAt?: string;
}

export interface CreateProducto {
  codigo: string;
  nombre: string;
  descripcion?: string;

  categoriaProductoId: string;

  unidadMedidaId: string;
  unidadMedida?: UnidadMedida;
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
  codigo?: string;
  nombre?: string;
  descripcion?: string;

  categoriaProductoId?: string;
  unidadMedidaId?: string;

  unidadMedida?: string;

  estado?: boolean;
}