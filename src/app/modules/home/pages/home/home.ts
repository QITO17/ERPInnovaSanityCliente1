import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { SessionService } from '../../../../core/auth/session.service';
import { ModuleCard } from '../../interfaces/moduleCard.interface';
import { ResumenCalidad } from '../../interfaces/resumen-calidad.interface';
import { modulesCards } from '../../modules/moduleCard.module';
import { HomeDashboardService } from '../../services/home-dashboard.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomeComponent {
  private readonly router = inject(Router);
  private readonly dashboard = inject(HomeDashboardService);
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

  readonly maximoSemanal = computed(() =>
    Math.max(
      1,
      ...(this.resumen()?.serie_semanal ?? []).flatMap((d) => [d.programadas, d.ejecutadas]),
    ),
  );
  readonly totalSemanal = computed(() =>
    (this.resumen()?.serie_semanal ?? []).reduce(
      (total, d) => total + d.programadas + d.ejecutadas,
      0,
    ),
  );
  readonly segmentosAcciones = computed(() => {
    const a = this.resumen()?.acciones_por_estado;
    return [
      { nombre: 'Pendientes', cantidad: a?.pendientes ?? 0, color: 'var(--chart-danger)' },
      { nombre: 'En proceso', cantidad: a?.en_proceso ?? 0, color: 'var(--chart-warning)' },
      { nombre: 'Por aprobar', cantidad: a?.por_aprobar ?? 0, color: 'var(--chart-warning)' },
      { nombre: 'Cerradas', cantidad: a?.cerradas ?? 0, color: 'var(--chart-success)' },
    ];
  });
  readonly totalAcciones = computed(() =>
    this.segmentosAcciones().reduce((total, a) => total + a.cantidad, 0),
  );
  readonly fondoAcciones = computed(() => {
    if (!this.totalAcciones()) return 'var(--data-border)';
    let porcentaje = 0;
    return (
      'conic-gradient(' +
      this.segmentosAcciones()
        .map((a) => {
          const inicio = porcentaje;
          porcentaje += (a.cantidad / this.totalAcciones()) * 100;
          return `${a.color} ${inicio}% ${porcentaje}%`;
        })
        .join(', ') +
      ')'
    );
  });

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
