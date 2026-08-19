import {
  Component,
  OnInit,
  inject,
  signal
} from '@angular/core';

import {
  MatDialog
} from '@angular/material/dialog';

import {
  MatSnackBar
} from '@angular/material/snack-bar';

import {
  MatButtonModule
} from '@angular/material/button';

import {
  MatIconModule
} from '@angular/material/icon';

import Swal from 'sweetalert2';

import { LugarAreaService } from './services/lugar-area';

import { LugarArea } from './models/lugar-area.model';

import { LugarAreaTable as LugarAreaTableComponent } from './components/lugar-area-table/lugar-area-table';

import { LugarAreaFormDialog as LugarAreaFormDialogComponent } from './components/lugar-area-form-dialog/lugar-area-form-dialog';

import { AppHeader } from '../../../../layouts/components/app-header/app-header';

import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { Router } from '@angular/router';

@Component({
  selector: 'app-lugar-area',

  standalone: true,

  imports: [
    LugarAreaTableComponent,
    AppHeader,
    AppFooter,
    MatIconModule,
    MatButtonModule
  ],

  templateUrl: './lugar-area.html',

  styleUrl: './lugar-area.scss'
})
export class LugarAreaComponent implements OnInit {

  private readonly service =
    inject(LugarAreaService);

  private readonly dialog =
    inject(MatDialog);

  private readonly snackBar =
    inject(MatSnackBar);

  readonly lugares =
    signal<LugarArea[]>([]);

  loading = false;

  ngOnInit(): void {

    this.obtenerLugarArea();

  }

  private readonly router = inject(Router);

  volverAdministracion(): void {
    this.router.navigate(['/maestros']);
  }

  obtenerLugarArea(): void {

    this.loading = true;

    this.service
      .getAll()
      .subscribe({

        next: response => {

          this.lugares.set(response.data);

          this.loading = false;

        },

        error: error => {

          console.error(error);

          this.loading = false;

          this.snackBar.open(
            'Error cargando lugares.',
            'Cerrar',
            {
              duration: 3000
            }
          );

        }

      });

  }

  nuevoLugar(): void {

    const dialogRef =
      this.dialog.open(
        LugarAreaFormDialogComponent,
        {
          width: '800px',
          maxWidth: '95vw',
          disableClose: true
        }
      );

    dialogRef.afterClosed().subscribe(result => {

      if (result) {

        this.obtenerLugarArea();

      }

    });

  }

  editarLugar(
    lugar: LugarArea
  ): void {

    const dialogRef =
      this.dialog.open(
        LugarAreaFormDialogComponent,
        {
          width: '800px',
          maxWidth: '95vw',
          disableClose: true,
          data: lugar
        }
      );

    dialogRef.afterClosed().subscribe(result => {

      if (result) {

        this.obtenerLugarArea();

      }

    });

  }

  eliminarLugar(
    lugar: LugarArea
  ): void {

    Swal.fire({

      title: '¿Eliminar registro?',

      text: `Se eliminará "${lugar.nombre}".`,

      icon: 'warning',

      showCancelButton: true,

      confirmButtonText: 'Sí, eliminar',

      cancelButtonText: 'Cancelar',

      confirmButtonColor: '#C53633',

      reverseButtons: true

    }).then(result => {

      if (!result.isConfirmed) {

        return;

      }

      this.service.delete(lugar.id)
        .subscribe({

          next: response => {

            Swal.fire({

              icon: 'success',

              title: 'Eliminado',

              text: response.message,

              timer: 1800,

              showConfirmButton: false

            });

            this.obtenerLugarArea();

          },

          error: error => {

            Swal.fire({

              icon: 'error',

              title: 'Error',

              text: error?.error?.message

            });

          }

        });

    });

  }

}