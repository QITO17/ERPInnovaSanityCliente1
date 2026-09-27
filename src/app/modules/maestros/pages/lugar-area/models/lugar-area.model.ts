export interface LugarArea {
  id: string;
  codigo: string;
  nombre: string;
  tipo: string;
  descripcion?: string;
  estado: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateLugarArea {
  codigo: string;
  nombre: string;
  tipo: string;
  descripcion?: string;
  estado?: boolean;
}

export interface UpdateLugarArea {
  codigo?: string;
  nombre?: string;
  tipo?: string;
  descripcion?: string;
  estado?: boolean;
}
