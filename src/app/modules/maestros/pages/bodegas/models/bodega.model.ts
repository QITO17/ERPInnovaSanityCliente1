export interface Bodega {
  id: string;
  codigo: string;
  nombre: string;
  tipo: string;
  descripcion: string;
  direccion: string;
  responsableId: string | null;
  estado: boolean;
  esBodegaPtDefault: boolean;
  esBodegaSeDefault?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateBodega {
  nombre: string;
  tipo: string;
  descripcion?: string;
  direccion?: string;
  responsableId?: string | null;
  estado?: boolean;
  esBodegaPtDefault?: boolean;
  esBodegaSeDefault?: boolean;
}

export interface UpdateBodega {
  nombre?: string;
  tipo?: string;
  descripcion?: string;
  direccion?: string;
  responsableId?: string | null;
  estado?: boolean;
  esBodegaPtDefault?: boolean;
  esBodegaSeDefault?: boolean;
}
