import { Permission } from "../../permissions/models/permission.model";
import { Menu } from "../../menus/models/menu.model";

export interface Role {

  id: string;

  nombre: string;

  descripcion: string;

  permisos?: Permission[];

  menus?: Menu[];

  createdAt?: Date;

  updatedAt?: Date;

}

export interface CreateRole {

  nombre: string;

  descripcion: string;

  permisos: string[];

  menus?: string[];


}

export interface UpdateRole {

  nombre?: string;

  descripcion?: string;

  permisos?: string[];

  menus?: string[];

}