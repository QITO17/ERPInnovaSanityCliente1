import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { capituloDesdeRuta } from '../../app/modules/manuales/manuales.utils';
import { AuthService } from '../../app/core/auth/auth.service';
import { SessionService } from '../../app/core/auth/session.service';
import { AppFooter } from '../../app/layouts/components/app-footer/app-footer';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AppFooter],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly session = inject(SessionService);
  readonly sidebarCollapsed = signal(false);
  readonly calidadExpanded = signal(false);
  readonly produccionExpanded = signal(false);
  readonly reportesExpanded = signal(false);

  toggleSidebar(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }

  toggleCalidad(): void {
    this.calidadExpanded.update((expanded) => !expanded);
  }

  toggleProduccion(): void {
    this.produccionExpanded.update((expanded) => !expanded);
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  capituloAyuda(): string | null {
    return capituloDesdeRuta(this.router.url);
  }

  puedeCalidad(): boolean {
    return this.session.hasAnyPermission([
      'calidad.configuracion.ver',
      'calidad.formatos.ver',
      'inspecciones.ver',
      'acciones_correctivas.ver',
    ]);
  }

  grupoActivo(ruta: string): boolean {
    const actual = this.router.url.split(/[?#]/)[0];
    return actual === ruta || actual.startsWith(`${ruta}/`);
  }

  puedeMaestros(): boolean {
    return this.session.hasAnyPermission([
      'Productos.Ver',
      'MateriasPrimas.Ver',
      'Proveedores.Ver',
      'CategoriaProducto.Ver',
      'Bodegas.Ver',
      'Vehiculos.Ver',
      'Cargos.Ver',
    ]);
  }

  puedeAdministracion(): boolean {
    return this.session.hasAnyPermission([
      'Usuarios.Ver',
      'Roles.Ver',
      'Permisos.Ver',
      'Menus.Ver',
    ]);
  }

  puedeInventario(): boolean {
    return this.session.hasPermission('Inventario.Ver');
  }

  puedeProduccion(): boolean {
    return this.session.hasAnyPermission([
      'produccion.formulas.ver',
      'produccion.ver',
      'produccion.control.ver',
    ]);
  }

  puedeVentas(): boolean {
    return this.session.hasPermission('ventas.pedidos.ver');
  }
}
