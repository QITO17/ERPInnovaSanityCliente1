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

import { VehiculosService } from './services/vehiculos';

import { Vehiculo } from './models/vehiculo.model';

import { VehiculoTable as VehiculoTableComponent } from './components/vehiculo-table/vehiculo-table';

import { VehiculoFormDialog as VehiculoFormDialogComponent } from './components/vehiculo-form-dialog/vehiculo-form-dialog';

import { AppHeader } from '../../../../layouts/components/app-header/app-header';

import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { Router } from '@angular/router';

@Component({
  selector: 'app-vehiculos',

  standalone: true,

  imports: [
    VehiculoTableComponent,
    AppHeader,
    AppFooter,
    MatButtonModule,
    MatIconModule
  ],

  templateUrl: './vehiculos.html',

  styleUrl: './vehiculos.scss'
})
export class VehiculosComponent implements OnInit {

  private readonly service =
    inject(VehiculosService);

  private readonly dialog =
    inject(MatDialog);

  private readonly snackBar =
    inject(MatSnackBar);

  readonly vehiculos =
    signal<Vehiculo[]>([]);

  loading = false;

  private readonly router = inject(Router);

  volverAdministracion(): void {
    this.router.navigate(['/maestros']);
  }


  ngOnInit(): void {

    this.obtenerVehiculos();

  }

  obtenerVehiculos(): void {

    this.loading = true;

    this.service.getAll().subscribe({

      next: response => {

        this.vehiculos.set(response.data);

        this.loading = false;

      },

      error: error => {

        console.error(error);

        this.loading = false;

        this.snackBar.open(
          'Error cargando vehículos.',
          'Cerrar',
          {
            duration: 3000
          }
        );

      }

    });

  }

  nuevoVehiculo(): void {

    const dialogRef =
      this.dialog.open(
        VehiculoFormDialogComponent,
        {
          width: '900px',
          maxWidth: '95vw',
          disableClose: true
        }
      );

    dialogRef.afterClosed().subscribe(result => {

      if (result) {

        this.obtenerVehiculos();

      }

    });

  }

  editarVehiculo(
    vehiculo: Vehiculo
  ): void {

    const dialogRef =
      this.dialog.open(
        VehiculoFormDialogComponent,
        {
          width: '900px',
          maxWidth: '95vw',
          disableClose: true,
          data: vehiculo
        }
      );

    dialogRef.afterClosed().subscribe(result => {

      if (result) {

        this.obtenerVehiculos();

      }

    });

  }

  eliminarVehiculo(
    vehiculo: Vehiculo
  ): void {

    Swal.fire({

      title: '¿Eliminar vehículo?',

      text: `Se eliminará ${vehiculo.placa}.`,

      icon: 'warning',

      showCancelButton: true,

      confirmButtonText: 'Eliminar',

      cancelButtonText: 'Cancelar',

      confirmButtonColor: '#C53633',

      reverseButtons: true

    }).then(result => {

      if (!result.isConfirmed) {

        return;

      }

      this.service.delete(vehiculo.id)
        .subscribe({

          next: response => {

            Swal.fire({

              icon: 'success',

              title: 'Eliminado',

              text: response.message,

              timer: 1800,

              showConfirmButton: false

            });

            this.obtenerVehiculos();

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