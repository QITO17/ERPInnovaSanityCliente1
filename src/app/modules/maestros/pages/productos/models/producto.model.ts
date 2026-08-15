export interface Producto {

  id: string;

  codigo: string;

  nombre: string;

  descripcion?: string;

  estado: boolean;

  createdAt?: string;

  updatedAt?: string;

}

export interface CreateProducto {

  codigo: string;

  nombre: string;

  descripcion?: string;

  estado: boolean;

}

export interface UpdateProducto {

  codigo?: string;

  nombre?: string;

  descripcion?: string;

  estado?: boolean;

}