export interface LugarArea {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  estado: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateLugarArea {
  codigo: string;
  nombre: string;
  descripcion?: string;
  estado?: boolean;
}

export interface UpdateLugarArea
  extends Partial<CreateLugarArea> {}