import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../../core/auth/auth.service';
import { SessionService } from '../../../../core/auth/session.service';
import { ModuleCard } from '../../interfaces/moduleCard.interface';
import { ResumenCalidad } from '../../interfaces/resumen-calidad.interface';
import { modulesCards } from '../../modules/moduleCard.module';
import { HomeDashboardService } from '../../services/home-dashboard.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomeComponent {
  private readonly router = inject(Router);
  private readonly dashboard = inject(HomeDashboardService);
  private readonly auth = inject(AuthService);
  readonly session = inject(SessionService);

  readonly resumen = signal<ResumenCalidad | null>(null);
  readonly cargandoResumen = signal(false);
  readonly errorResumen = signal(false);
  readonly puedeVerCalidad = computed(() => this.session.hasPermission('calidad.ver'));
  readonly nombreUsuario = computed(() => this.session.userName().split(' ')[0] || '');
  readonly modulos = computed(() =>
    modulesCards.filter(
      (modulo) => !modulo.permission || this.session.hasPermission(modulo.permission),
    ),
  );

  private resumenSolicitado = false;

  constructor() {
    effect(() => {
      if (this.puedeVerCalidad() && !this.resumenSolicitado) {
        this.cargarResumen();
      }
    });
  }

  abrir(modulo: ModuleCard): void {
    void this.router.navigate([modulo.route]);
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  verTareas(): void {
    void this.router.navigate(['/calidad/acciones-correctivas'], {
      queryParams: { tareas: 'pendientes' },
    });
  }

  cargarResumen(): void {
    this.resumenSolicitado = true;
    this.cargandoResumen.set(true);
    this.errorResumen.set(false);

    this.dashboard
      .obtenerResumenCalidad()
      .pipe(finalize(() => this.cargandoResumen.set(false)))
      .subscribe({
        next: (respuesta) => this.resumen.set(respuesta.data),
        error: () => {
          this.errorResumen.set(true);
        },
      });
  }
}
