import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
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

  puedeCalidad(): boolean {
    return this.session.hasPermission('calidad.ver');
  }

  puedeInventario(): boolean {
    return this.session.hasPermission('Inventario.Ver');
  }

  puedeProduccion(): boolean {
    return this.session.hasAnyPermission(['produccion.ver', 'produccion.control.ver']);
  }

  puedeVentas(): boolean {
    return this.session.hasPermission('ventas.pedidos.ver');
  }
}
