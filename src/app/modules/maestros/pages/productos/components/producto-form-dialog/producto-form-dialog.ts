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

import {
  MatFormFieldModule
} from '@angular/material/form-field';

import {
  MatInputModule
} from '@angular/material/input';

import {
  MatButtonModule
} from '@angular/material/button';

import {
  MatIconModule
} from '@angular/material/icon';

import {
  MatProgressSpinnerModule
} from '@angular/material/progress-spinner';

import {
  MatSlideToggleModule
} from '@angular/material/slide-toggle';

import Swal from 'sweetalert2';

import {
  ProductosService
} from '../../services/productos';

import {
  Producto,
  CreateProducto,
  UpdateProducto
} from '../../models/producto.model';

@Component({
  selector: 'app-producto-form-dialog',
  standalone: true,

  templateUrl: './producto-form-dialog.html',

  styleUrl: './producto-form-dialog.scss',

  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule
  ]
})
export class ProductoFormDialogComponent {

  private readonly fb =
    inject(FormBuilder);

  private readonly dialogRef =
    inject(
      MatDialogRef<ProductoFormDialogComponent>
    );

  private readonly service =
    inject(ProductosService);

  readonly producto =
    inject<Producto | null>(
      MAT_DIALOG_DATA
    );

  readonly loading =
    signal(false);


  readonly form =
    this.fb.nonNullable.group({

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

      estado: [
        true
      ]

    });


  get editando(): boolean {

    return !!this.producto;

  }


  ngOnInit(): void {

    if (!this.producto) {

      return;

    }

    this.form.patchValue({

      codigo:
        this.producto.codigo,

      nombre:
        this.producto.nombre,

      descripcion:
        this.producto.descripcion ?? '',

      estado:
        this.producto.estado

    });

  }


  guardar(): void {

    this.form.markAllAsTouched();

    if (this.form.invalid) {

      return;

    }

    if (this.loading()) {

      return;

    }

    this.loading.set(true);

    const value =
      this.form.getRawValue();


    const body: CreateProducto = {

      codigo:
        value.codigo.trim(),

      nombre:
        value.nombre.trim(),

      descripcion:
        value.descripcion.trim(),

      estado:
        value.estado

    };


    const request = this.editando

      ? this.service.update(
          this.producto!.id,

          body as UpdateProducto
        )

      : this.service.create(
          body
        );


    request.subscribe({

      next: response => {

        this.loading.set(false);

        Swal.fire({

          title: this.editando
            ? 'Producto actualizado'
            : 'Producto creado',

          text:
            response.message,

          icon: 'success',

          timer: 1800,

          showConfirmButton: false

        });

        this.dialogRef.close(true);

      },

      error: error => {

        this.loading.set(false);

        Swal.fire({

          title: 'Error',

          text:
            error?.error?.message ??
            'No fue posible guardar el producto.',

          icon: 'error'

        });

      }

    });

  }


  cancelar(): void {

    if (this.loading()) {

      return;

    }

    this.dialogRef.close(false);

  }

}