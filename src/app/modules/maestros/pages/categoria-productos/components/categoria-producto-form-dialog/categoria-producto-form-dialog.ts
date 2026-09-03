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
import { MatSelectModule } from '@angular/material/select';
import { CommonModule } from '@angular/common';

import Swal from 'sweetalert2';

import { CategoriaProductoService } from '../../services/categoria-producto';

import {
  CategoriaProducto,
  CrearCategoriaProductoDto,
  ActualizarCategoriaProductoDto,
  ClasificacionMp
} from '../../models/categoria-producto.model';

@Component({
  selector: 'app-categoria-producto-form-dialog',
  standalone: true,

  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule
  ],

  templateUrl: './categoria-producto-form-dialog.html',
  styleUrl: './categoria-producto-form-dialog.scss'
})
export class CategoriaProductoFormDialogComponent {

  private readonly fb = inject(FormBuilder);

  private readonly dialogRef =
    inject(MatDialogRef<CategoriaProductoFormDialogComponent>);

  private readonly service =
    inject(CategoriaProductoService);

  readonly categoria =
    inject<CategoriaProducto | null>(MAT_DIALOG_DATA);

  loading = false;

  readonly clasificacionesMp = [
    {
      value: null,
      label: 'No aplica'
    },
    {
      value: 'PERECEDERA' as ClasificacionMp,
      label: 'Materia prima perecedera'
    },
    {
      value: 'NO_PERECEDERA' as ClasificacionMp,
      label: 'Materia prima no perecedera'
    }
  ];

  readonly form = this.fb.nonNullable.group({

    codigo: [
      '',
      [
        Validators.required,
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
      null as string | null,
      [
        Validators.maxLength(500)
      ]
    ],

    clasificacionMp: [
      null as ClasificacionMp | null,
      []
    ],

    estado: [
      true,
      [
        Validators.required
      ]
    ]

  });

  get editando(): boolean {
    return !!this.categoria;
  }

  ngOnInit(): void {

    if (!this.categoria) {
      return;
    }

    this.form.patchValue({

      codigo: this.categoria.codigo,

      nombre: this.categoria.nombre,

      descripcion: this.categoria.descripcion ?? null,

      clasificacionMp: this.categoria.clasificacionMp ?? null,

      estado: this.categoria.estado

    });

  }

  guardar(): void {

    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    this.loading = true;

    const formValue = this.form.getRawValue();

    const body: CrearCategoriaProductoDto = {

      codigo: formValue.codigo.trim(),

      nombre: formValue.nombre.trim(),

      descripcion: formValue.descripcion ? formValue.descripcion.trim() : null,

      clasificacionMp: formValue.clasificacionMp,

      estado: formValue.estado

    };

    if (this.editando) {

      const updateBody: ActualizarCategoriaProductoDto = {

        codigo: body.codigo,

        nombre: body.nombre,

        descripcion: body.descripcion,

        clasificacionMp: body.clasificacionMp,

        estado: body.estado

      };

      this.service
        .update(
          this.categoria!.id,
          updateBody
        )
        .subscribe({

          next: (response) => {

            this.loading = false;

            Swal.fire({
              title: 'Categoría actualizada',
              text: response.message,
              icon: 'success',
              timer: 1800,
              showConfirmButton: false
            });

            this.dialogRef.close(true);

          },

          error: (error) => {

            this.loading = false;

            let errorMessage =
              error?.error?.message ??
              'Error al actualizar la categoría.';

            if (error?.error?.errors) {
              console.error('Errores de validación:', error.error.errors);
            }

            Swal.fire({
              title: 'Error',
              text: errorMessage,
              icon: 'error'
            });

          }

        });

    } else {

      this.service
        .create(body)
        .subscribe({

          next: (response) => {

            this.loading = false;

            Swal.fire({
              title: 'Categoría creada',
              text: response.message,
              icon: 'success',
              timer: 1800,
              showConfirmButton: false
            });

            this.dialogRef.close(true);

          },

          error: (error) => {

            this.loading = false;

            let errorMessage =
              error?.error?.message ??
              'Error al crear la categoría.';

            if (error?.error?.errors) {
              console.error('Errores de validación:', error.error.errors);
            }

            Swal.fire({
              title: 'Error',
              text: errorMessage,
              icon: 'error'
            });

          }

        });

    }

  }

  cerrar(): void {
    this.dialogRef.close(false);
  }

}
