import { Role } from "../../../../core/models/role.model";


export interface User {

  id: string;

  nombre: string;

  usuario: string;
  cargoId?: string | null;
  cargo?: { id: string; nombre: string; estado: boolean; descripcion?: string | null } | null;
  correo: string;

  estado: boolean;

  rolId: string;

  createdAt: string;

  updatedAt: string;

  rol: Role;

}

export interface CreateUser {

  nombre: string;

  usuario: string;
  cargoId?: string | null;
  correo: string;

  password: string;

  rolId: string;

}

export interface UpdateUser {

  nombre?: string;

  usuario?: string;
  cargoId?: string | null;
  estado?: boolean;
  correo?: string;

  password?: string;

  rolId?: string;

}
