import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  EMPTY,
  Subject,
  catchError,
  exhaustMap,
  filter,
  finalize,
  fromEvent,
  merge,
  timer,
} from 'rxjs';
import { ResumenCierre } from '../../interfaces/resumen-cierre.interface';
import { textoEstado } from '../../../../shared/estado';
import { SessionService } from '../../../../core/auth/session.service';
import { ModuleCard } from '../../interfaces/moduleCard.interface';
import { ResumenCalidad } from '../../interfaces/resumen-calidad.interface';
import { modulesCards } from '../../modules/moduleCard.module';
import { HomeDashboardService } from '../../services/home-dashboard.service';
import { ResumenProduccion } from '../../interfaces/resumen-produccion.interface';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomeComponent {
  readonly cierres = signal<ResumenCierre | null>(null);
  readonly cargandoCierres = signal(false);
  readonly errorCierres = signal(false);
  readonly textoEstado = textoEstado;
  private readonly actualizarCierres$ = new Subject<void>();
  private readonly router = inject(Router);
  private readonly dashboard = inject(HomeDashboardService);
  readonly session = inject(SessionService);

  readonly resumen = signal<ResumenCalidad | null>(null);
  readonly cargandoResumen = signal(false);
  readonly errorResumen = signal(false);
  readonly puedeVerCalidad = computed(() =>
    this.session.hasAnyPermission([
      'calidad.configuracion.ver',
      'calidad.formatos.ver',
      'inspecciones.ver',
      'acciones_correctivas.ver',
    ]),
  );
  readonly puedeVerProduccion = computed(
    () =>
      this.session.hasPermission('produccion.ver') ||
      this.session.hasPermission('produccion.control.ver'),
  );
  readonly graficosCalidad = computed(() =>
    this.puedeVerCalidad() && !this.cargandoResumen() && !this.errorResumen()
      ? this.resumen()
      : null,
  );
  private readonly hoyBogota = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date());
  private readonly anioActual = Number(this.hoyBogota.find((p) => p.type === 'year')!.value);
  readonly periodoProduccion = signal({
    anio: this.anioActual,
    mes: Number(this.hoyBogota.find((p) => p.type === 'month')!.value),
  });
  readonly meses = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ];
  readonly resumenProduccion = signal<ResumenProduccion | null>(null);
  readonly cargandoProduccion = signal(false);
  readonly errorProduccion = signal(false);
  private readonly reintentoProduccion = signal(0);
  readonly aniosProduccion = computed(() => {
    const inicio = Math.min(
      this.resumenProduccion()?.primerAnio ?? this.anioActual,
      this.periodoProduccion().anio,
      this.anioActual - 5,
    );
    const fin = Math.max(this.anioActual + 1, this.periodoProduccion().anio);
    return Array.from({ length: fin - inicio + 1 }, (_, i) => fin - i);
  });
  readonly nombreUsuario = computed(() => this.session.userName().split(' ')[0] || '');
  readonly modulos = computed(() =>
    modulesCards.filter(
      (modulo) =>
        !modulo.permission ||
        (Array.isArray(modulo.permission)
          ? this.session.hasAnyPermission(modulo.permission)
          : this.session.hasPermission(modulo.permission)),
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
    effect((onCleanup) => {
      if (!this.session.hasPermission('inspecciones.ver')) {
        this.cierres.set(null);
        return;
      }
      const sub = merge(timer(0, 60000), fromEvent(window, 'focus'), this.actualizarCierres$)
        .pipe(
          filter(() => document.visibilityState !== 'hidden'),
          exhaustMap(() => {
            this.cargandoCierres.set(true);
            return this.dashboard.obtenerInspeccionesPorCerrar().pipe(
              finalize(() => this.cargandoCierres.set(false)),
              catchError(() => {
                this.errorCierres.set(true);
                return EMPTY;
              }),
            );
          }),
        )
        .subscribe((respuesta) => {
          this.cierres.set(respuesta.data);
          this.errorCierres.set(false);
        });
      onCleanup(() => sub.unsubscribe());
    });
    effect(() => {
      if (this.puedeVerCalidad() && !this.resumenSolicitado) {
        this.cargarResumen();
      }
    });
    effect((onCleanup) => {
      if (!this.puedeVerProduccion()) {
        this.resumenProduccion.set(null);
        return;
      }
      const { anio, mes } = this.periodoProduccion();
      this.reintentoProduccion();
      this.cargandoProduccion.set(true);
      this.errorProduccion.set(false);
      const consulta = this.dashboard
        .obtenerResumenProduccion(anio, mes)
        .pipe(finalize(() => this.cargandoProduccion.set(false)))
        .subscribe({
          next: (respuesta) => this.resumenProduccion.set(respuesta.data),
          error: () => this.errorProduccion.set(true),
        });
      onCleanup(() => consulta.unsubscribe());
    });
  }

  cambiarPeriodoProduccion(anio: number, mes: number): void {
    if (
      !Number.isInteger(anio) ||
      anio < 1900 ||
      anio > 2200 ||
      !Number.isInteger(mes) ||
      mes < 1 ||
      mes > 12
    )
      return;
    this.periodoProduccion.set({ anio, mes });
  }

  actualizarCierres(): void {
    this.actualizarCierres$.next();
  }
  abrirInspeccion(id?: string): void {
    void this.router.navigate(id ? ['/calidad/inspecciones', id] : ['/calidad/inspecciones']);
  }

  moverMesProduccion(delta: number): void {
    const { anio, mes } = this.periodoProduccion();
    const fecha = new Date(anio, mes - 1 + delta, 1);
    this.cambiarPeriodoProduccion(fecha.getFullYear(), fecha.getMonth() + 1);
  }

  reintentarProduccion(): void {
    this.reintentoProduccion.update((intento) => intento + 1);
  }

  abrir(modulo: ModuleCard): void {
    if (modulo.route === '/calidad/configuracion') {
      const destino = this.session.hasPermission('calidad.configuracion.ver')
        ? '/calidad/configuracion'
        : this.session.hasPermission('calidad.formatos.ver')
          ? '/calidad/formatos'
          : this.session.hasPermission('inspecciones.ver')
            ? '/calidad/inspecciones'
            : '/calidad/acciones-correctivas';
      void this.router.navigate([destino]);
      return;
    }
    if (modulo.route === '/produccion') {
      const destino = this.session.hasPermission('produccion.formulas.ver')
        ? '/produccion/formulas'
        : this.session.hasPermission('produccion.ver')
          ? '/produccion/ordenes'
          : '/produccion/control';
      void this.router.navigate([destino]);
      return;
    }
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
