import { User } from '../models/user.model';
import { Role } from '../models/role.model';
import { Permission } from '../models/permission.model';
import { Menu } from '../models/menu.model';

export interface LoginResponse {
  token: string;
  refreshToken: string;

  usuario: User;

  rol: Role;

  permisos: Permission[];

  menus: Menu[];
}
