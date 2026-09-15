import { Component, inject, signal } from '@angular/core';

import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { MatFormFieldModule } from '@angular/material/form-field';

import { MatInputModule } from '@angular/material/input';

import { MatButtonModule } from '@angular/material/button';

import { MatIconModule } from '@angular/material/icon';

import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { MatSelectModule } from '@angular/material/select';

import Swal from 'sweetalert2';

import { ProductosService } from '../../services/productos';

import { CategoriasProductosService } from '../../services/categorias-productos';

import {
  Producto,
  CreateProducto,
  UpdateProducto,
  CategoriaProducto,
  UnidadMedida,
  TipoProducto,
  CondicionTermica,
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
    MatSelectModule,
  ],
})
export class ProductoFormDialogComponent {
  private readonly fb = inject(FormBuilder);

  private readonly dialogRef = inject(MatDialogRef<ProductoFormDialogComponent>);

  private readonly service = inject(ProductosService);

  private readonly categoriasService = inject(CategoriasProductosService);

  readonly producto = inject<Producto | null>(MAT_DIALOG_DATA);

  readonly loading = signal(false);

  readonly loadingCategorias = signal(false);

  readonly categorias = signal<CategoriaProducto[]>([]);

  readonly unidadesMedida = signal<UnidadMedida[]>([]);

  readonly condicionesTermicas = signal<CondicionTermica[]>([]);

  readonly tiposProducto: ReadonlyArray<{ value: TipoProducto; label: string }> = [
    { value: 'MP', label: 'Materia prima' },
    { value: 'INSUMO', label: 'Insumo' },
    { value: 'EMPAQUE', label: 'Material de empaque' },
    { value: 'PT', label: 'Producto terminado' },
  ];

  readonly form = this.fb.nonNullable.group({
    codigo: [''],

    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],

    tipoProducto: this.fb.nonNullable.control<TipoProducto>('MP', [Validators.required]),

    categoriaProductoId: ['', [Validators.required]],

    unidadMedidaId: ['', Validators.required],

    condicionTermicaId: this.fb.control<string | null>(null),

    descripcion: ['', [Validators.maxLength(500)]],

    estado: [true],
  });

  get editando(): boolean {
    return !!this.producto;
  }

  obtenerUnidades(): void {
    this.categoriasService.getAllUnidades().subscribe({
      next: (response) => {
        this.unidadesMedida.set(response.data.filter((x) => x.estado));
      },
    });
  }

  ngOnInit(): void {
    this.obtenerCategorias();
    this.obtenerUnidades();
    this.obtenerCondicionesTermicas();

    this.form.controls.categoriaProductoId.valueChanges.subscribe(() => {
      this.actualizarValidacionCondicionTermica();
    });
    if (!this.producto) {
      return;
    }

    this.form.patchValue({
      codigo: this.producto.codigo,

      nombre: this.producto.nombre,

      tipoProducto: this.producto.tipoProducto,

      categoriaProductoId:
        this.producto.categoriaProductoId ??
        this.producto.categoriaProducto?.id ??
        this.producto.categoria?.id ??
        '',

      unidadMedidaId:
        this.producto.unidadMedidaId ??
        (typeof this.producto.unidadMedida === 'object' ? this.producto.unidadMedida.id : ''),

      condicionTermicaId:
        this.producto.condicionTermicaId ?? this.producto.condicionTermica?.id ?? null,

      descripcion: this.producto.descripcion ?? '',

      estado: this.producto.estado,
    });

    this.actualizarValidacionCondicionTermica();
  }

  obtenerCondicionesTermicas(): void {
    this.service.getCondicionesTermicas().subscribe({
      next: (response) => this.condicionesTermicas.set(response.data),
      error: (error) => {
        Swal.fire({
          title: 'Error',
          text: error?.error?.message ?? 'No fue posible cargar las condiciones térmicas.',
          icon: 'error',
        });
      },
    });
  }

  esCategoriaCarnica(): boolean {
    const categoria = this.categorias().find(
      (item) => item.id === this.form.controls.categoriaProductoId.value,
    );
    return (
      categoria?.codigo === 'MP-CAR' || categoria?.nombre?.trim().toUpperCase() === 'MP CÁRNICAS'
    );
  }

  private actualizarValidacionCondicionTermica(): void {
    const control = this.form.controls.condicionTermicaId;
    if (this.esCategoriaCarnica()) {
      control.setValidators([Validators.required]);
    } else {
      control.clearValidators();
      control.setValue(null, { emitEvent: false });
    }
    control.updateValueAndValidity({ emitEvent: false });
  }

  obtenerCategorias(): void {
    this.loadingCategorias.set(true);

    this.categoriasService.getAll().subscribe({
      next: (response) => {
        const categoriasActivas = response.data.filter((categoria) => categoria.estado);

        this.categorias.set(categoriasActivas);

        this.actualizarValidacionCondicionTermica();

        this.loadingCategorias.set(false);
      },

      error: (error) => {
        console.error('Error cargando categorías de productos:', error);

        this.loadingCategorias.set(false);

        Swal.fire({
          title: 'Error',

          text: error?.error?.message ?? 'No fue posible cargar las categorías de productos.',

          icon: 'error',
        });
      },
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

    const value = this.form.getRawValue();

    const body: CreateProducto = {
      nombre: value.nombre.trim(),

      descripcion: value.descripcion.trim(),

      tipoProducto: value.tipoProducto,

      categoriaProductoId: value.categoriaProductoId,

      unidadMedidaId: value.unidadMedidaId,

      condicionTermicaId: this.esCategoriaCarnica() ? value.condicionTermicaId : null,

      estado: value.estado,
    };

    const request = this.editando
      ? this.service.update(this.producto!.id, body as UpdateProducto)
      : this.service.create(body);

    request.subscribe({
      next: (response) => {
        this.loading.set(false);

        Swal.fire({
          title: this.editando ? 'Producto actualizado' : 'Producto creado',

          text: response.message,

          icon: 'success',

          timer: 1800,

          showConfirmButton: false,
        });

        this.dialogRef.close(true);
      },

      error: (error) => {
        this.loading.set(false);

        Swal.fire({
          title: 'Error',

          text: error?.error?.message ?? 'No fue posible guardar el producto.',

          icon: 'error',
        });
      },
    });
  }

  cancelar(): void {
    if (this.loading()) {
      return;
    }

    this.dialogRef.close(false);
  }
}
