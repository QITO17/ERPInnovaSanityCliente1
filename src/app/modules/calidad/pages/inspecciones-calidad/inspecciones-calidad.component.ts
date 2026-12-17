import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import {
  FormatoCalidad,
  InspeccionCalidad,
  ProgramacionFormato,
} from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';
import { SolicitudCalidadProduccion } from '../../../produccion/models/control-produccion.model';
import { SessionService } from '../../../../core/auth/session.service';
import { IniciarInspeccionDialogComponent } from '../../components/iniciar-inspeccion-dialog/iniciar-inspeccion-dialog.component';
import { AsignarInspectoresDialogComponent } from '../../components/asignar-inspectores-dialog/asignar-inspectores-dialog.component';

@Component({
  selector: 'app-inspecciones-calidad',
  standalone: true,
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    AppHeader,
    AppFooter,
  ],
  templateUrl: './inspecciones-calidad.component.html',
  styleUrl: './inspecciones-calidad.component.scss',
})
export class InspeccionesCalidadComponent implements OnInit {
  private readonly api = inject(CalidadApiService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly session = inject(SessionService);
  readonly solicitudesProduccion = signal<SolicitudCalidadProduccion[]>([]);
  readonly errorSolicitudes = signal('');
  readonly cargando = signal(true);
  readonly iniciando = signal<string | null>(null);
  readonly programados = signal<ProgramacionFormato[]>([]);
  readonly formatos = signal<FormatoCalidad[]>([]);
  readonly inspecciones = signal<InspeccionCalidad[]>([]);
  readonly hoy = new Date().toISOString().slice(0, 10);

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    let terminadas = 0;
    const terminar = () => {
      if (++terminadas === 4) this.cargando.set(false);
    };
    this.api.programacionesPendientes(this.hoy).subscribe({
      next: (r) => this.programados.set(r.data),
      error: terminar,
      complete: terminar,
    });
    this.api.formatosOperativos().subscribe({
      next: (r) => this.formatos.set(r.data),
      error: terminar,
      complete: terminar,
    });
    this.api.listarInspecciones().subscribe({
      next: (r) => this.inspecciones.set(r.data),
      error: terminar,
      complete: terminar,
    });
    this.errorSolicitudes.set('');
    this.api.solicitudesProduccion().subscribe({
      next: (r) => this.solicitudesProduccion.set(r.data),
      error: () => {
        this.errorSolicitudes.set(
          'No fue posible cargar las solicitudes de producción. Actualiza la bandeja para reintentar.',
        );
        terminar();
      },
      complete: terminar,
    });
  }

  atenderSolicitud(solicitud: SolicitudCalidadProduccion): void {
    if (this.iniciando() || !this.session.hasPermission('inspecciones.crear')) return;
    this.iniciando.set(solicitud.id);
    this.api.atenderSolicitudProduccion(solicitud.id).subscribe({
      next: (r) => {
        void this.router.navigate(['/calidad/inspecciones', r.data.id]);
      },
      error: (e) => {
        this.iniciando.set(null);
        this.snack.open(e.error?.message || 'No fue posible atender la solicitud.', 'Cerrar', {
          duration: 4500,
        });
      },
      complete: () => this.iniciando.set(null),
    });
  }

  iniciar(formato: FormatoCalidad, programacionId?: string): void {
    if (this.iniciando() || !this.session.hasPermission('inspecciones.crear')) return;
    this.dialog
      .open(IniciarInspeccionDialogComponent, {
        width: '560px',
        maxWidth: '95vw',
        disableClose: true,
        data: { formatoId: formato.id, formatoNombre: formato.nombre },
      })
      .afterClosed()
      .subscribe((lugarInspeccionId?: string) => {
        if (!lugarInspeccionId) return;
        this.iniciando.set(formato.id);
        this.api.iniciarInspeccion(formato.id, lugarInspeccionId, programacionId).subscribe({
          next: (r) => this.router.navigate(['/calidad/inspecciones', r.data.id]),
          error: (e) => {
            this.snack.open(e.error?.message ?? 'No fue posible iniciar la inspección.', 'Cerrar', {
              duration: 4500,
            });
            this.iniciando.set(null);
          },
          complete: () => this.iniciando.set(null),
        });
      });
  }

  abrir(id: string): void {
    this.router.navigate(['/calidad/inspecciones', id]);
  }

  asignar(id: string): void {
    if (!this.session.hasPermission('inspecciones.asignar')) return;
    this.dialog.open(AsignarInspectoresDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      data: { inspeccionId: id },
    }).afterClosed().subscribe((resultado) => {
      if (resultado) this.cargar();
    });
  }

  asignarProgramacion(id: string): void {
    if (!this.session.hasPermission('inspecciones.asignar')) return;
    this.dialog.open(AsignarInspectoresDialogComponent, {
      width: '560px', maxWidth: '95vw', data: { programacionId: id },
    }).afterClosed().subscribe((resultado) => { if (resultado) this.cargar(); });
  }
}
