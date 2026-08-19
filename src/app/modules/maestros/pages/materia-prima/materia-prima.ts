import {
  Component,
  inject,
  signal
} from '@angular/core';

import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

import Swal from 'sweetalert2';

import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';

import { MateriaPrimaService } from './services/materia-prima';

import {
  MateriaPrimaTable as MateriaPrimaTableComponent
} from './components/materia-prima-table/materia-prima-table';

import {
  MateriaPrimaFormDialogComponent
} from './components/materia-prima-form-dialog/materia-prima-form-dialog';

import {
  MateriaPrima as MateriaPrimaModelo
} from './models/materia-prima.model';
import { Router } from '@angular/router';


@Component({
  selector: 'app-materia-prima',

  standalone: true,

  imports: [
    MatIconModule,
    MatButtonModule,
    AppFooter,
    AppHeader,
    MateriaPrimaTableComponent
  ],

  templateUrl: './materia-prima.html',

  styleUrl: './materia-prima.scss'
})
export class MateriaPrima {

  private readonly materiaPrimaService =
    inject(MateriaPrimaService);

  private readonly dialog =
    inject(MatDialog);


  readonly materiasPrimas =
    signal<MateriaPrimaModelo[]>([]);

  ngOnInit(): void {

    this.loadMateriasPrimas();

  }
  private readonly router = inject(Router);

  volverAdministracion(): void {
    this.router.navigate(['/maestros']);
  }
  /**
   * Cargar materias primas
   */
  loadMateriasPrimas(): void {

    this.materiaPrimaService
      .getAll()
      .subscribe({

        next: (response) => {

          this.materiasPrimas.set(
            response.data
          );

        },

        error: (error) => {

          console.error(
            'Error cargando materias primas:',
            error
          );

          Swal.fire({
            title: 'Error',
            text:
              error?.error?.message ??
              'No fue posible cargar las materias primas.',
            icon: 'error'
          });

        }

      });

  }


  /**
   * Crear materia prima
   */
  createMateriaPrima(): void {

    const dialogRef =
      this.dialog.open(
        MateriaPrimaFormDialogComponent,
        {
          width: '850px',
          maxWidth: '95vw',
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

        this.loadMateriasPrimas();

      });

  }


  /**
   * Editar materia prima
   */
  editMateriaPrima(
    materiaPrima: MateriaPrimaModelo
  ): void {

    const dialogRef =
      this.dialog.open(
        MateriaPrimaFormDialogComponent,
        {
          width: '850px',
          maxWidth: '95vw',
          disableClose: true,

          data: materiaPrima
        }
      );


    dialogRef
      .afterClosed()
      .subscribe(saved => {

        if (!saved) {
          return;
        }

        this.loadMateriasPrimas();

      });

  }


  /**
   * Eliminar materia prima
   */
  deleteMateriaPrima(
    materiaPrima: MateriaPrimaModelo
  ): void {

    Swal.fire({

      title: '¿Eliminar materia prima?',

      text:
        `Se eliminará "${materiaPrima.nombre}".`,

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


      this.materiaPrimaService
        .delete(materiaPrima.id)
        .subscribe({

          next: (response) => {

            Swal.fire({

              title: 'Eliminada',

              text: response.message,

              icon: 'success',

              timer: 1800,

              showConfirmButton: false

            });


            this.loadMateriasPrimas();

          },


          error: (error) => {

            console.error(
              'Error eliminando materia prima:',
              error
            );


            Swal.fire({

              title: 'Error',

              text:
                error?.error?.message ??
                'No fue posible eliminar la materia prima.',

              icon: 'error'

            });

          }

        });

    });

  }

}