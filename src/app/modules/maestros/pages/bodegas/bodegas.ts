import {
  Component,
  inject,
  signal
} from '@angular/core';

import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

import Swal from 'sweetalert2';

import { Router } from '@angular/router';

import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';

import { BodegaService } from './services/bodega';

import {
  BodegaTable as BodegaTableComponent
} from './components/bodega-table/bodega-table';

import {
  BodegaFormDialogComponent
} from './components/bodega-form-dialog/bodega-form-dialog';

import {
  Bodega as BodegaModelo
} from './models/bodega.model';

@Component({
  selector: 'app-bodega',
  standalone: true,

  imports: [
    MatIconModule,
    MatButtonModule,
    AppFooter,
    AppHeader,
    BodegaTableComponent
  ],

  templateUrl: './bodegas.html',
  styleUrl: './bodegas.scss'
})
export class Bodega {

  /* =========================================================
     SERVICIOS
     ========================================================= */

  private readonly bodegaService =
    inject(BodegaService);

  private readonly dialog =
    inject(MatDialog);

  private readonly router =
    inject(Router);


  /* =========================================================
     DATOS
     ========================================================= */

  readonly bodegas =
    signal<BodegaModelo[]>([]);


  /* =========================================================
     INICIALIZACIÓN
     ========================================================= */

  ngOnInit(): void {
    this.loadBodegas();
  }


  /* =========================================================
     VOLVER A MAESTROS
     ========================================================= */

  volverAdministracion(): void {
    this.router.navigate(['/maestros']);
  }


  /* =========================================================
     CARGAR BODEGAS
     ========================================================= */

  loadBodegas(): void {

    this.bodegaService
      .getAll()
      .subscribe({

        next: (response) => {

          this.bodegas.set(
            response.data
          );

        },

        error: (error) => {

          console.error(
            'Error cargando bodegas:',
            error
          );

          Swal.fire({
            title: 'Error',
            text:
              error?.error?.message ??
              'No fue posible cargar las bodegas.',
            icon: 'error'
          });

        }

      });

  }


  /* =========================================================
     CREAR BODEGA
     ========================================================= */

  createBodega(): void {

    const dialogRef =
      this.dialog.open(
        BodegaFormDialogComponent,
        {
          width: '850px',
          maxWidth: '95vw',
          maxHeight: '92vh',
          disableClose: true,
          data: null
        }
      );


    dialogRef
      .afterClosed()
      .subscribe(saved => {

        if (!saved) {
          return;
        }

        this.loadBodegas();

      });

  }


  /* =========================================================
     EDITAR BODEGA
     ========================================================= */

  editBodega(
    bodega: BodegaModelo
  ): void {

    const dialogRef =
      this.dialog.open(
        BodegaFormDialogComponent,
        {
          width: '850px',
          maxWidth: '95vw',
          maxHeight: '92vh',
          disableClose: true,
          data: bodega
        }
      );


    dialogRef
      .afterClosed()
      .subscribe(saved => {

        if (!saved) {
          return;
        }

        this.loadBodegas();

      });

  }


  /* =========================================================
     ELIMINAR BODEGA
     ========================================================= */

  deleteBodega(
    bodega: BodegaModelo
  ): void {

    Swal.fire({
      title: '¿Eliminar bodega?',

      text:
        `Se eliminará "${bodega.nombre}".`,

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


      this.bodegaService
        .delete(bodega.id)
        .subscribe({

          next: (response) => {

            Swal.fire({
              title: 'Eliminada',

              text: response.message,

              icon: 'success',

              timer: 1800,

              showConfirmButton: false
            });

            this.loadBodegas();

          },


          error: (error) => {

            console.error(
              'Error eliminando bodega:',
              error
            );

            Swal.fire({
              title: 'Error',

              text:
                error?.error?.message ??
                'No fue posible eliminar la bodega.',

              icon: 'error'
            });

          }

        });

    });

  }

}
