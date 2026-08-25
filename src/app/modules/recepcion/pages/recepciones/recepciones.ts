import {
  Component,
  OnInit,
  inject,
  signal
} from '@angular/core';

import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import Swal from 'sweetalert2';

import { RecepcionService } from '../../services/recepcion';
import { Recepcion } from '../../models/recepcion.model';

import {
  RecepcionTable as RecepcionTableComponent
} from './components/recepcion-table/recepcion-table';

import {
  RecepcionFormDialog as RecepcionFormDialogComponent
} from './components/recepcion-form-dialog/recepcion-form-dialog';

import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { Router } from '@angular/router';

@Component({
  selector: 'app-recepcion',
  standalone: true,
  imports: [
    RecepcionTableComponent,
    AppHeader,
    AppFooter,
    MatIconModule,
    MatButtonModule
  ],
  templateUrl: './recepciones.html',
  styleUrl: './recepciones.scss'
})
export class Recepciones implements OnInit {

  private readonly recepcionService =
    inject(RecepcionService);

  private readonly dialog =
    inject(MatDialog);

  private readonly snackBar =
    inject(MatSnackBar);

  private readonly router =
    inject(Router);

  readonly recepciones =
    signal<Recepcion[]>([]);

  loading = false;

  ngOnInit(): void {
    this.obtenerRecepciones();
  }

  // ============================================================
  // VOLVER
  // ============================================================

  volver(): void {
    this.router.navigate(['/']);
  }

  // ============================================================
  // LISTAR RECEPCIONES
  // GET /api/recepciones
  // ============================================================

  obtenerRecepciones(): void {
    this.loading = true;

    this.recepcionService
      .getAll()
      .subscribe({
        next: response => {
          this.recepciones.set(
            response.data ?? []
          );

          this.loading = false;
        },

        error: error => {
          console.error(
            'Error cargando recepciones:',
            error
          );

          this.loading = false;

          this.snackBar.open(
            'Error cargando recepciones',
            'Cerrar',
            {
              duration: 3000
            }
          );
        }
      });
  }

  // ============================================================
  // NUEVA RECEPCIÓN
  // ============================================================

  nuevaRecepcion(): void {
    const dialogRef =
      this.dialog.open(
        RecepcionFormDialogComponent,
        {
          width: '1100px',
          maxWidth: '96vw',
          maxHeight: '95vh',
          disableClose: true
        }
      );

    dialogRef
      .afterClosed()
      .subscribe(result => {
        if (result) {
          this.obtenerRecepciones();
        }
      });
  }

  // ============================================================
  // EDITAR RECEPCIÓN
  // ============================================================

  editarRecepcion(
    recepcion: Recepcion
  ): void {
    const dialogRef =
      this.dialog.open(
        RecepcionFormDialogComponent,
        {
          width: '1100px',
          maxWidth: '96vw',
          maxHeight: '95vh',
          disableClose: true,
          data: recepcion
        }
      );

    dialogRef
      .afterClosed()
      .subscribe(result => {
        if (result) {
          this.obtenerRecepciones();
        }
      });
  }

  // ============================================================
  // ELIMINAR RECEPCIÓN
  // DELETE /api/recepciones/:id
  // ============================================================

  eliminarRecepcion(
    recepcion: Recepcion
  ): void {

    Swal.fire({
      title: '¿Eliminar recepción?',
      text:
        `Se eliminará la recepción "${recepcion.numero}".`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#C53633',
      cancelButtonColor: '#6c757d',
      reverseButtons: true
    }).then(result => {

      if (!result.isConfirmed) {
        return;
      }

      this.recepcionService
        .delete(recepcion.id)
        .subscribe({

          next: response => {

            Swal.fire({
              title: 'Eliminada',
              text:
                response.message ??
                'Recepción eliminada correctamente.',
              icon: 'success',
              timer: 1800,
              showConfirmButton: false
            });

            this.obtenerRecepciones();
          },

          error: error => {

            Swal.fire({
              title: 'Error',
              text:
                error?.error?.message ??
                'No fue posible eliminar la recepción.',
              icon: 'error'
            });

          }

        });

    });
  }
}