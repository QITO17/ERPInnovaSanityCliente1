import { Component, inject } from '@angular/core';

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

import Swal from 'sweetalert2';

import { MateriaPrimaService } from '../../services/materia-prima';

import {
  MateriaPrima,
  CreateMateriaPrima,
  UpdateMateriaPrima
} from '../../models/materia-prima.model';

@Component({
  selector: 'app-materia-prima-form-dialog',
  standalone: true,

  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule
  ],

  templateUrl: './materia-prima-form-dialog.html',
  styleUrl: './materia-prima-form-dialog.scss'
})
export class MateriaPrimaFormDialogComponent {

  private readonly fb = inject(FormBuilder);

  private readonly dialogRef =
    inject(MatDialogRef<MateriaPrimaFormDialogComponent>);

  private readonly service =
    inject(MateriaPrimaService);

  readonly materiaPrima =
    inject<MateriaPrima | null>(MAT_DIALOG_DATA);

  loading = false;

  readonly form = this.fb.nonNullable.group({

    codigo: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(50)
      ]
    ],

    nombre: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(150)
      ]
    ],

    descripcion: [
      '',
      [
        Validators.maxLength(500)
      ]
    ],

    unidadMedida: [
      '',
      [
        Validators.maxLength(30)
      ]
    ],

    estado: [
      true,
      [
        Validators.required
      ]
    ]

  });

  get editando(): boolean {
    return !!this.materiaPrima;
  }

  ngOnInit(): void {

    if (!this.materiaPrima) {
      return;
    }

    this.form.patchValue({

      codigo: this.materiaPrima.codigo,

      nombre: this.materiaPrima.nombre,

      descripcion: this.materiaPrima.descripcion ?? '',

      unidadMedida: this.materiaPrima.unidadMedida ?? '',

      estado: this.materiaPrima.estado

    });

  }

  guardar(): void {

    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    this.loading = true;

    const formValue = this.form.getRawValue();

    const body: CreateMateriaPrima = {

      codigo: formValue.codigo.trim(),

      nombre: formValue.nombre.trim(),

      descripcion: formValue.descripcion.trim(),

      unidadMedida: formValue.unidadMedida.trim(),

      estado: formValue.estado

    };

    if (this.editando) {

      const updateBody: UpdateMateriaPrima = {

        codigo: body.codigo,

        nombre: body.nombre,

        descripcion: body.descripcion,

        unidadMedida: body.unidadMedida,

        estado: body.estado

      };

      this.service
        .update(
          this.materiaPrima!.id,
          updateBody
        )
        .subscribe({

          next: (response) => {

            this.loading = false;

            Swal.fire({
              title: 'Materia prima actualizada',
              text: response.message,
              icon: 'success',
              timer: 1800,
              showConfirmButton: false
            });

            this.dialogRef.close(true);

          },

          error: (error) => {

            this.loading = false;

            Swal.fire({
              title: 'Error',
              text:
                error?.error?.message ??
                'No fue posible actualizar la materia prima.',
              icon: 'error'
            });

          }

        });

      return;
    }

    this.service
      .create(body)
      .subscribe({

        next: (response) => {

          this.loading = false;

          Swal.fire({
            title: 'Materia prima creada',
            text: response.message,
            icon: 'success',
            timer: 1800,
            showConfirmButton: false
          });

          this.dialogRef.close(true);

        },

        error: (error) => {

          this.loading = false;

          Swal.fire({
            title: 'Error',
            text:
              error?.error?.message ??
              'No fue posible crear la materia prima.',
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