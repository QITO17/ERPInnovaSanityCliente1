import {
  Component,
  inject,
  signal
} from '@angular/core';

import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';

import Swal from 'sweetalert2';

import { VehiculosService } from '../../services/vehiculos';
import { ProveedoresService } from '../../../proveedores/services/proveedores';

import { CommonModule } from '@angular/common';

import {
  Vehiculo,
  CreateVehiculo,
  UpdateVehiculo
} from '../../models/vehiculo.model';

import { Proveedor } from '../../../proveedores/models/proveedor.model';

@Component({
  selector: 'app-vehiculo-form-dialog',
  standalone: true,
  templateUrl: './vehiculo-form-dialog.html',
  styleUrl: './vehiculo-form-dialog.scss',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    CommonModule
  ]
})
export class VehiculoFormDialog {

  private readonly fb = inject(FormBuilder);

  private readonly vehiculosService =
    inject(VehiculosService);

  private readonly proveedoresService =
    inject(ProveedoresService);

  private readonly dialogRef =
    inject(MatDialogRef<VehiculoFormDialog>);

  readonly vehiculo =
    inject<Vehiculo | null>(MAT_DIALOG_DATA);

  loading = false;

  // CAMBIO: ahora es un signal
  readonly proveedores =
    signal<Proveedor[]>([]);

  readonly form = this.fb.nonNullable.group({

    codigo: [
      '',
      [
        Validators.required,
        Validators.maxLength(50)
      ]
    ],

    placa: [
      '',
      [
        Validators.required,
        Validators.maxLength(20)
      ]
    ],

    tipoVehiculo: [
      '',
      [
        Validators.required,
        Validators.maxLength(50)
      ]
    ],

    marca: [
      '',
      [
        Validators.maxLength(80)
      ]
    ],

    modelo: [
      '',
      [
        Validators.maxLength(80)
      ]
    ],

    capacidadKg: [0],

    proveedorId: [
      '',
      Validators.required
    ],

    descripcion: [
      '',
      [
        Validators.maxLength(500)
      ]
    ],

    estado: [true]

  });

  get editando(): boolean {
    return !!this.vehiculo;
  }

  ngOnInit(): void {
    this.cargarProveedores();
  }

  cargarProveedores(): void {

    this.proveedoresService.getAll().subscribe({

      next: response => {

        // CAMBIO: usamos .set()
        this.proveedores.set(response.data);

        if (!this.vehiculo) {
          return;
        }

        this.form.patchValue({

          codigo: this.vehiculo.codigo,
          placa: this.vehiculo.placa,
          tipoVehiculo: this.vehiculo.tipoVehiculo,
          marca: this.vehiculo.marca ?? '',
          modelo: this.vehiculo.modelo ?? '',
          capacidadKg: this.vehiculo.capacidadKg ?? 0,
          proveedorId: this.vehiculo.proveedorId,
          descripcion: this.vehiculo.descripcion ?? '',
          estado: this.vehiculo.estado

        });

      },

      error: error => {

        console.error(
          'Error cargando proveedores:',
          error
        );

      }

    });

  }

  guardar(): void {

    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    this.loading = true;

    const value = this.form.getRawValue();

    const body: CreateVehiculo = {

      codigo: value.codigo.trim(),

      placa: value.placa
        .trim()
        .toUpperCase(),

      tipoVehiculo:
        value.tipoVehiculo.trim(),

      marca:
        value.marca.trim(),

      modelo:
        value.modelo.trim(),

      capacidadKg:
        Number(value.capacidadKg),

      proveedorId:
        value.proveedorId,

      descripcion:
        value.descripcion.trim(),

      estado:
        value.estado

    };

    const request = this.editando

      ? this.vehiculosService.update(
          this.vehiculo!.id,
          body as UpdateVehiculo
        )

      : this.vehiculosService.create(body);

    request.subscribe({

      next: response => {

        this.loading = false;

        Swal.fire({

          title: this.editando
            ? 'Vehículo actualizado'
            : 'Vehículo creado',

          text: response.message,

          icon: 'success',

          timer: 1800,

          showConfirmButton: false

        });

        this.dialogRef.close(true);

      },

      error: error => {

        this.loading = false;

        Swal.fire({

          title: 'Error',

          text:
            error?.error?.message ??
            'No fue posible guardar el vehículo.',

          icon: 'error'

        });

      }

    });

  }

  cancelar(): void {

    if (this.loading) {
      return;
    }

    this.dialogRef.close(false);

  }

}