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

import {
  MatSelectModule
} from '@angular/material/select';

import Swal from 'sweetalert2';

import {
  ProductosService
} from '../../services/productos';

import {
  CategoriasProductosService
} from '../../services/categorias-productos';

import {
  Producto,
  CreateProducto,
  UpdateProducto,
  CategoriaProducto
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
    MatSlideToggleModule,
    MatSelectModule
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

  private readonly categoriasService =
    inject(CategoriasProductosService);

  readonly producto =
    inject<Producto | null>(
      MAT_DIALOG_DATA
    );

  readonly loading =
    signal(false);

  readonly loadingCategorias =
    signal(false);

  readonly categorias =
    signal<CategoriaProducto[]>([]);

  readonly unidadesMedida: string[] = [
    'kg',
    'g',
    'mg',
    'L',
    'mL',
    'unidad',
    'caja',
    'bulto',
    'saco',
    'paquete'
  ];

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

      categoriaProductoId: [
        '',
        [
          Validators.required
        ]
      ],

      unidadMedida: [
        '',
        [
          Validators.required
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

    this.obtenerCategorias();

    if (!this.producto) {

      return;

    }

    this.form.patchValue({

      codigo:
        this.producto.codigo,

      nombre:
        this.producto.nombre,

      categoriaProductoId:
        this.producto.categoriaProductoId,

      unidadMedida:
        this.producto.unidadMedida,

      descripcion:
        this.producto.descripcion ?? '',

      estado:
        this.producto.estado

    });

  }


  obtenerCategorias(): void {

    this.loadingCategorias.set(true);

    this.categoriasService
      .getAll()
      .subscribe({

        next: response => {

          const categoriasActivas =
            response.data.filter(
              categoria =>
                categoria.estado
            );

          this.categorias.set(
            categoriasActivas
          );

          this.loadingCategorias.set(false);

        },

        error: error => {

          console.error(
            'Error cargando categorías de productos:',
            error
          );

          this.loadingCategorias.set(false);

          Swal.fire({

            title: 'Error',

            text:
              error?.error?.message ??
              'No fue posible cargar las categorías de productos.',

            icon: 'error'

          });

        }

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

      categoriaProductoId:
        value.categoriaProductoId,

      unidadMedida:
        value.unidadMedida,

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