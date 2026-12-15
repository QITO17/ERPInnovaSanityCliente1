import { Injectable, computed, signal } from '@angular/core';
import { User } from '../models/user.model';
import { Role } from '../models/role.model';
import { Permission } from '../models/permission.model';
import { Menu } from '../models/menu.model';

@Injectable({
  providedIn: 'root',
})
export class SessionService {
  // ===========================
  // Estado de la sesión
  // ===========================

  private readonly _user = signal<User | null>(null);

  private readonly _role = signal<Role | null>(null);

  private readonly _permissions = signal<Permission[]>([]);

  private readonly _menus = signal<Menu[]>([]);

  readonly user = this._user.asReadonly();

  readonly role = this._role.asReadonly();

  readonly permissions = this._permissions.asReadonly();

  readonly menus = this._menus.asReadonly();

  readonly isAuthenticated = computed(() => this._user() !== null);

  readonly userName = computed(() => this._user()?.nombre ?? '');

  readonly roleName = computed(() => this._role()?.nombre ?? '');

  setUser(user: User): void {
    this._user.set(user);
  }

  setRole(role: Role): void {
    this._role.set(role);
  }

  setPermissions(permissions: Permission[]): void {
    this._permissions.set(permissions);
  }

  setMenus(menus: Menu[]): void {
    this._menus.set(menus);
  }

  setSession(data: { usuario: User; rol: Role; permisos: Permission[]; menus: Menu[] }): void {
    this._user.set(data.usuario);
    this._role.set(data.rol);
    this._permissions.set(data.permisos);
    this._menus.set(data.menus);
  }

  /** Informativo para la interfaz; no concede permisos por nombre de rol. */
  isAdministrator(): boolean {
    const roleName = (this._role()?.nombre ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLocaleLowerCase();
    return roleName === 'admin' || roleName.startsWith('administrador');
  }

  hasPermission(permission: string): boolean {
    return this._permissions().some((x) => x.nombre === permission);
  }

  hasAnyPermission(permissions: string[]): boolean {
    return permissions.some((permission) => this.hasPermission(permission));
  }

  hasAllPermissions(permissions: string[]): boolean {
    return permissions.every((permission) => this.hasPermission(permission));
  }

  hasRole(roleName: string): boolean {
    return this._role()?.nombre === roleName;
  }

  clear(): void {
    this._user.set(null);
    this._role.set(null);
    this._permissions.set([]);
    this._menus.set([]);
  }
}
