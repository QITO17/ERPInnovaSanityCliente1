export interface Bodega {
  id: string;
  codigo: string;
  nombre: string;
  tipo: string;
  descripcion: string;
  direccion: string;
  responsableId: string | null;
  estado: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateBodega {
  codigo: string;
  nombre: string;
  tipo: string;
  descripcion?: string;
  direccion?: string;
  responsableId?: string | null;
  estado?: boolean;
}

export interface UpdateBodega {
  codigo?: string;
  nombre?: string;
  tipo?: string;
  descripcion?: string;
  direccion?: string;
  responsableId?: string | null;
  estado?: boolean;
}
