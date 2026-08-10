import { Role } from "../../../../core/models/role.model";


export interface User {

  id: string;

  nombre: string;

  correo: string;

  estado: boolean;

  rolId: string;

  createdAt: string;

  updatedAt: string;

  rol: Role;

}

export interface CreateUser {

  nombre: string;

  correo: string;

  password: string;

  rolId: string;

}

export interface UpdateUser {

  nombre?: string;

  correo?: string;

  password?: string;

  rolId?: string;

}