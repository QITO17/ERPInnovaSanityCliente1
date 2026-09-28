import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { SessionService } from '../auth/session.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent {
  private readonly auth = inject(AuthService);
  readonly session = inject(SessionService);

  cerrarSesion(): void { this.auth.logout(); }
  puedeCalidad(): boolean { return this.session.hasPermission('calidad.ver'); }
  puedeInventario(): boolean { return this.session.hasPermission('Inventario.Ver'); }
  puedeProduccion(): boolean { return this.session.hasAnyPermission(['produccion.ver', 'produccion.control.ver']); }
}
