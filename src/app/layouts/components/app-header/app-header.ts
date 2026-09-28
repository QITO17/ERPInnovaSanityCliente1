import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/auth/auth.service';
import { LoginResponse } from '../../../core/interfaces/login-response.interface';
import { signal } from '@angular/core';
import { SessionService } from '../../../core/auth/session.service';

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './app-header.html',
  styleUrl: './app-header.scss',
  imports: [CommonModule, RouterLink, RouterLinkActive],
})
export class AppHeader {
  private readonly authService = inject(AuthService);
  readonly session = inject(SessionService);

  logo = 'assets/logos/logo_1.png';

  readonly user = signal<Omit<LoginResponse, 'token' | 'refreshToken'> | null>(null);

  calidadAbierto = false;

  produccionAbierto = false;
  ventasAbierto = false;

  ngOnInit(): void {
    this.authService.getProfile().subscribe({
      next: (resp) => {
        console.log(resp.data);
        this.user.set(resp.data);
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }

  puedeCalidad(): boolean {
    return this.session.hasPermission('calidad.ver');
  }

  puedeProduccion(): boolean {
    return this.session.hasAnyPermission(['produccion.ver', 'produccion.control.ver']);
  }

  puedeConfigurarProduccion(): boolean {
    return this.session.hasPermission('produccion.ver');
  }

  puedeControlProduccion(): boolean {
    return this.session.hasPermission('produccion.control.ver');
  }

  puedePedidos(): boolean {
    return this.session.hasPermission('ventas.pedidos.ver');
  }
}
