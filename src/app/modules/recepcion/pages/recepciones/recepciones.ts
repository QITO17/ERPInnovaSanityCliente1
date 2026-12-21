import { MaestroEncabezado } from '../../../maestros/shared/maestro-encabezado';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';

import { SessionService } from '../../../../core/auth/session.service';
import { ApiErrorResponse } from '../../../../core/interfaces/api-response.interface';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { Recepcion } from '../../models/recepcion.model';
import { RecepcionService } from '../../services/recepcion';
import { RecepcionFormDialog } from './components/recepcion-form-dialog/recepcion-form-dialog';
import { RecepcionTable } from './components/recepcion-table/recepcion-table';

@Component({
  selector: 'app-recepcion',
  standalone: true,
  imports: [MaestroEncabezado,RecepcionTable, AppHeader, AppFooter, MatIconModule, MatButtonModule],
  templateUrl: './recepciones.html',
  styleUrl: './recepciones.scss',
})
export class Recepciones implements OnInit {
  private readonly recepcionService = inject(RecepcionService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);

  readonly recepciones = signal<Recepcion[]>([]);
  readonly loading = signal(false);

  get puedeCrear(): boolean {
    return this.session.hasPermission('Recepcion.Crear');
  }

  ngOnInit(): void {
    this.obtenerRecepciones();
  }

  obtenerRecepciones(): void {
    this.loading.set(true);
    this.recepcionService.getAll().subscribe({
      next: (response) => {
        this.recepciones.set(response.data ?? []);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        const body = error.error as ApiErrorResponse | null;
        this.snackBar.open(body?.message ?? 'Error cargando recepciones', 'Cerrar', {
          duration: 4000,
        });
      },
    });
  }

  nuevaRecepcion(): void {
    if (!this.puedeCrear) {
      this.snackBar.open('No tienes permiso para crear recepciones.', 'Cerrar', { duration: 3000 });
      return;
    }

    const dialogRef = this.dialog.open(RecepcionFormDialog, {
      width: 'min(1100px, calc(100vw - 32px))',
      maxWidth: 'calc(100vw - 32px)',
      maxHeight: 'calc(100dvh - 32px)',
      panelClass: 'recepcion-form-panel',
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((recepcion: Recepcion | null | undefined) => {
      if (recepcion?.id) {
        this.snackBar.open(`Recepción ${recepcion.numero} creada correctamente.`, 'Cerrar', {
          duration: 3000,
        });
        void this.router.navigate(['/recepcion', recepcion.id]);
      }
    });
  }

  abrirRecepcion(recepcion: Recepcion): void {
    void this.router.navigate(['/recepcion', recepcion.id]);
  }
}
