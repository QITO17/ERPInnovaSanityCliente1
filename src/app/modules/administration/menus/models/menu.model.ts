export interface Menu {

  id: string;

  nombre: string;

  ruta: string;

  icono: string;

  orden: number;

  createdAt?: Date;

  updatedAt?: Date;

}

export interface CreateMenu {

  nombre: string;

  ruta: string;

  icono: string;

  orden: number;

}