export interface MateriaPrima {

  id: string;

  codigo: string;

  nombre: string;

  descripcion: string;

  unidadMedida: string;

  estado: boolean;

  createdAt?: string;

  updatedAt?: string;

}

export interface CreateMateriaPrima {

  codigo: string;

  nombre: string;

  descripcion?: string;

  unidadMedida?: string;

  estado?: boolean;

}

export interface UpdateMateriaPrima {

  codigo?: string;

  nombre?: string;

  descripcion?: string;

  unidadMedida?: string;

  estado?: boolean;

}