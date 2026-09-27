export interface Permission {
  id: string;

  nombre: string;

  modulo: string;

  descripcion: string;

  createdAt?: Date;

  updatedAt?: Date;
}

export interface CreatePermission {
  nombre: string;

  descripcion: string;

  modulo: string;
}

export interface UpdatePermission {
  nombre: string;

  descripcion: string;

  modulo: string;
}
