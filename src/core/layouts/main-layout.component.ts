import { AfterViewInit, Component, ElementRef, HostListener, ViewChild, inject, signal } from '@angular/core';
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
export class MainLayoutComponent implements AfterViewInit {
  @ViewChild('menuNav') private menuNav?: ElementRef<HTMLElement>;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly session = inject(SessionService);
  readonly sidebarCollapsed = signal(false);
  readonly hayMasMenus = signal(false);

  ngAfterViewInit(): void {
    setTimeout(() => this.actualizarIndicador());
  }

  @HostListener('window:resize')
  alCambiarTamano(): void {
    this.actualizarIndicador();
  }

  toggleSidebar(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }

  actualizarIndicador(elemento = this.menuNav?.nativeElement): void {
    if (!elemento) return;
    const margen = 8;
    this.hayMasMenus.set(elemento.scrollTop + elemento.clientHeight < elemento.scrollHeight - margen);
  }

  verMasMenus(elemento = this.menuNav?.nativeElement): void {
    elemento?.scrollBy({ top: Math.max(160, elemento.clientHeight * 0.65), behavior: 'smooth' });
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
