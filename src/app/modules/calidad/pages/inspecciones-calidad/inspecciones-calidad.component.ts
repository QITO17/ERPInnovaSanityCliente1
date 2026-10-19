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
import { IniciarInspeccionDialogComponent } from '../../components/iniciar-inspeccion-dialog/iniciar-inspeccion-dialog.component';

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
      if (++terminadas === 3) this.cargando.set(false);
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
  }

  iniciar(formato: FormatoCalidad): void {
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
        this.api.iniciarInspeccion(formato.id, lugarInspeccionId).subscribe({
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
}
