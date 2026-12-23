import { MaestroEncabezado } from '../../maestros/shared/maestro-encabezado';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import Swal from 'sweetalert2';
import { SessionService } from '../../../core/auth/session.service';
import { DatosReporteComponent, RegistroReporte } from '../shared/datos-reporte.component';
import { ReportesDescargaService } from '../shared/reportes-descarga.service';
import {
  AccionReporte,
  CatalogosCalidad,
  FiltrosCalidad,
  ResultadoCalidad,
} from './trazabilidad-calidad.models';
import { TrazabilidadCalidadService } from './trazabilidad-calidad.service';

@Component({
  selector: 'app-trazabilidad-calidad',
  standalone: true,
  imports: [
    MaestroEncabezado,
    FormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatSelectModule,
    DatosReporteComponent,
  ],
  templateUrl: './trazabilidad-calidad.component.html',
  styleUrl: './trazabilidad-calidad.component.scss',
})
export class TrazabilidadCalidadComponent {
  private readonly api = inject(TrazabilidadCalidadService);
  private readonly descarga = inject(ReportesDescargaService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly session = inject(SessionService);
  readonly cargando = signal(false);
  readonly cargandoCatalogos = signal(false);
  readonly errorCatalogos = signal(false);
  readonly exportando = signal(false);
  readonly errorConsulta = signal('');
  readonly resultado = signal<ResultadoCalidad | null>(null);
  readonly catalogos = signal<CatalogosCalidad>({
    tipos: [],
    formatos: [],
    lugares: [],
    productos: [],
    ordenes: [],
    estados: [],
    estadosAccion: [],
  });
  readonly kpis = [
    ['inspecciones', 'Inspecciones'],
    ['conformes', 'Inspecciones conformes'],
    ['con_desviacion', 'Inspecciones con desviación'],
    ['desviaciones', 'Desviaciones'],
    ['acciones_correctivas', 'Acciones correctivas'],
    ['acciones_abiertas', 'Acciones abiertas'],
    ['pendientes_aprobacion', 'Pendientes de aprobación'],
    ['acciones_cerradas', 'Acciones cerradas'],
  ];
  private readonly hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(
    new Date(),
  );
  formulario: FiltrosCalidad = {
    fechaInicio: `${this.hoy.slice(0, 7)}-01`,
    fechaFin: this.hoy,
    tipoId: '',
    formatoId: '',
    estado: '',
    lugarId: '',
    productoId: '',
    ordenId: '',
    soloDesviaciones: false,
    soloAcciones: false,
    estadoAccion: '',
  };
  private filtrosAplicados: FiltrosCalidad | null = null;
  private secuencia = 0;

  constructor() {
    this.cargarCatalogos();
  }

  cargarCatalogos(): void {
    this.cargandoCatalogos.set(true);
    this.errorCatalogos.set(false);
    this.api
      .catalogos()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (respuesta) => {
          this.catalogos.set(respuesta.data);
          this.cargandoCatalogos.set(false);
        },
        error: (error) => {
          this.cargandoCatalogos.set(false);
          this.errorCatalogos.set(true);
          this.mostrarError(error, 'No se pudieron cargar los filtros');
        },
      });
  }

  formatosVisibles() {
    return this.catalogos().formatos.filter(
      (formato) => !this.formulario.tipoId || formato.tipoId === this.formulario.tipoId,
    );
  }

  buscar(): void {
    if (this.cargando()) return;
    if (
      !this.formulario.fechaInicio ||
      !this.formulario.fechaFin ||
      this.formulario.fechaInicio > this.formulario.fechaFin
    ) {
      void Swal.fire({
        icon: 'warning',
        title: 'Revisa el rango de fechas',
        text: 'Indica una fecha inicio y una fecha fin válidas, en orden cronológico.',
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#2f7075',
      });
      return;
    }
    this.filtrosAplicados = { ...this.formulario };
    this.consultar(1, this.resultado()?.limite || 20);
  }

  private consultar(pagina: number, limite: number): void {
    if (!this.filtrosAplicados) return;
    const secuencia = ++this.secuencia;
    this.cargando.set(true);
    this.errorConsulta.set('');
    this.api
      .consultar(this.filtrosAplicados, pagina, limite)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (respuesta) => {
          if (secuencia !== this.secuencia) return;
          this.resultado.set(respuesta.data);
          this.cargando.set(false);
        },
        error: (error) => {
          if (secuencia !== this.secuencia) return;
          this.cargando.set(false);
          this.resultado.set(null);
          this.errorConsulta.set(error.error?.message || 'No fue posible consultar el reporte.');
          this.mostrarError(error, 'No se pudo consultar la trazabilidad de calidad');
        },
      });
  }

  cambiarPagina(evento: PageEvent): void {
    this.consultar(evento.pageIndex + 1, evento.pageSize);
  }

  contextoAccion(accion: AccionReporte): RegistroReporte {
    return Object.fromEntries(
      Object.entries(accion).filter(
        ([clave]) => !['origen', 'campos', 'seguimientos', 'evidencias', 'tareas'].includes(clave),
      ),
    );
  }

  gruposAccion(accion: AccionReporte) {
    return [
      { titulo: 'Campos dinámicos', filas: accion.campos },
      { titulo: 'Seguimientos y nuevas mediciones', filas: accion.seguimientos },
      { titulo: 'Evidencias y documentación', filas: accion.evidencias },
      { titulo: 'Tareas asociadas', filas: accion.tareas },
    ];
  }

  abrirInspeccion(id: string): void {
    const url = this.router.serializeUrl(this.router.createUrlTree(['/calidad/inspecciones', id]));
    window.open(url, '_blank', 'noopener');
  }

  abrirAcciones(): void {
    const url = this.router.serializeUrl(
      this.router.createUrlTree(['/calidad/acciones-correctivas']),
    );
    window.open(url, '_blank', 'noopener');
  }

  async exportarPdf(): Promise<void> {
    if (!this.filtrosAplicados || !this.resultado()?.total || this.exportando() || this.cargando())
      return;
    const filtros = { ...this.filtrosAplicados };
    this.exportando.set(true);
    try {
      await this.descarga.descargar(
        'trazabilidad-calidad',
        filtros,
        `Trazabilidad_Calidad_${filtros.fechaInicio}_${filtros.fechaFin}.pdf`,
      );
    } finally {
      this.exportando.set(false);
    }
  }

  private mostrarError(error: unknown, titulo: string): void {
    const respuesta = error as { status?: number; error?: { message?: string } };
    void Swal.fire({
      title: titulo,
      text: respuesta.error?.message || 'Inténtalo nuevamente.',
      icon: respuesta.status === 422 || respuesta.status === 403 ? 'warning' : 'error',
      confirmButtonText: 'Aceptar',
      confirmButtonColor: '#2f7075',
    });
  }
}
