export interface Menu {
  id: string;
  nombre: string;
  ruta: string;
  icono: string;
  orden: number;
}

export interface CreateMenu {
  nombre: string;
  ruta: string;
  icono: string;
  orden: number;
}
