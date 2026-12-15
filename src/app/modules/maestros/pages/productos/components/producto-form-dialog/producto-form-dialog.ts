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
import { finalize } from 'rxjs';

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
  FamiliaMpCarnica,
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

  readonly erroresGuardado = signal<string[]>([]);

  readonly loadingCategorias = signal(false);
  readonly categoriasCargadas = signal(false);

  readonly categorias = signal<CategoriaProducto[]>([]);

  readonly unidadesMedida = signal<UnidadMedida[]>([]);

  readonly condicionesTermicas = signal<CondicionTermica[]>([]);

  readonly familiasMpCarnicas = signal<FamiliaMpCarnica[]>([]);

  readonly creandoFamilia = signal(false);

  readonly mostrarNuevaFamilia = signal(false);

  readonly tiposProducto: ReadonlyArray<{ value: TipoProducto; label: string }> = [
    { value: 'MP', label: 'Materia prima' },
    { value: 'INSUMO', label: 'Insumo' },
    { value: 'EMPAQUE', label: 'Material de empaque' },
    { value: 'PT', label: 'Producto terminado' },
    { value: 'SE', label: 'Semielaborado (se fabrica con OS y se utiliza como MP)' },
  ];

  readonly form = this.fb.nonNullable.group({
    codigo: [''],

    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],

    tipoProducto: this.fb.nonNullable.control<TipoProducto>('MP', [Validators.required]),

    categoriaProductoId: ['', [Validators.required]],

    unidadMedidaId: ['', Validators.required],

    condicionTermicaId: this.fb.control<string | null>(null),

    familiaMpCarnicaId: this.fb.control<string | null>(null),

    nuevaFamiliaNombre: [''],

    descripcion: ['', [Validators.maxLength(500)]],

    estado: [true],
  });

  get editando(): boolean {
    return !!this.producto;
  }

  obtenerUnidades(): void {
    this.categoriasService.getAllUnidades().subscribe({
      next: (response) => {
        this.unidadesMedida.set(
          response.data.filter((x) => x.estado || x.id === this.form.controls.unidadMedidaId.value),
        );
      },
    });
  }

  ngOnInit(): void {
    if (this.producto) this.form.patchValue({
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
        (this.producto.unidadMedida && typeof this.producto.unidadMedida === 'object'
          ? this.producto.unidadMedida.id
          : ''),

      condicionTermicaId:
        this.producto.condicionTermicaId ?? this.producto.condicionTermica?.id ?? null,

      familiaMpCarnicaId:
        this.producto.familiaMpCarnicaId ?? this.producto.familiaMpCarnica?.id ?? null,

      descripcion: this.producto.descripcion ?? '',

      estado: this.producto.estado,
    }, { emitEvent: false });

    this.form.controls.categoriaProductoId.valueChanges.subscribe(() => {
      this.actualizarValidacionesCarnicas();
    });
    this.form.controls.tipoProducto.valueChanges.subscribe(() => {
      this.actualizarValidacionesCarnicas();
    });
    this.obtenerCategorias();
    this.obtenerUnidades();
    this.obtenerCondicionesTermicas();
    this.obtenerFamiliasMpCarnicas();
  }

  obtenerFamiliasMpCarnicas(): void {
    this.service.getFamiliasMpCarnicas().subscribe({
      next: (response) => this.familiasMpCarnicas.set(response.data),
      error: (error) => {
        Swal.fire({
          title: 'Error',
          text: error?.error?.message ?? 'No fue posible cargar las familias cárnicas.',
          icon: 'error',
        });
      },
    });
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
      this.form.controls.tipoProducto.value === 'MP' &&
      (categoria?.codigo === 'MP-CAR' || categoria?.nombre?.trim().toUpperCase() === 'MP CÁRNICAS')
    );
  }

  private actualizarValidacionesCarnicas(): void {
    if (this.loadingCategorias() || !this.categoriasCargadas()) return;
    const condicion = this.form.controls.condicionTermicaId;
    const familia = this.form.controls.familiaMpCarnicaId;
    if (this.esCategoriaCarnica()) {
      condicion.setValidators([Validators.required]);
      familia.setValidators([Validators.required]);
    } else {
      condicion.clearValidators();
      condicion.setValue(null, { emitEvent: false });
      familia.clearValidators();
      familia.setValue(null, { emitEvent: false });
      this.mostrarNuevaFamilia.set(false);
    }
    condicion.updateValueAndValidity({ emitEvent: false });
    familia.updateValueAndValidity({ emitEvent: false });
  }

  alternarNuevaFamilia(): void {
    this.mostrarNuevaFamilia.update((visible) => !visible);
    this.form.controls.nuevaFamiliaNombre.setValue('');
  }

  crearFamilia(): void {
    const nombre = this.form.controls.nuevaFamiliaNombre.value.trim();
    if (nombre.length < 2 || nombre.length > 100 || this.creandoFamilia()) {
      void Swal.fire({
        title: 'Nombre requerido',
        text: 'Escribe un nombre de familia entre 2 y 100 caracteres.',
        icon: 'warning',
      });
      return;
    }

    this.creandoFamilia.set(true);
    this.service.createFamiliaMpCarnica(nombre).subscribe({
      next: (response) => {
        const familias = [...this.familiasMpCarnicas(), response.data].sort((a, b) =>
          a.nombre.localeCompare(b.nombre),
        );
        this.familiasMpCarnicas.set(familias);
        this.form.controls.familiaMpCarnicaId.setValue(response.data.id);
        this.form.controls.nuevaFamiliaNombre.setValue('');
        this.mostrarNuevaFamilia.set(false);
        this.creandoFamilia.set(false);
        void Swal.fire({
          title: 'Familia creada',
          text: `${response.data.nombre} quedó seleccionada para el producto.`,
          icon: 'success',
          timer: 1600,
          showConfirmButton: false,
        });
      },
      error: (error) => {
        this.creandoFamilia.set(false);
        void Swal.fire({
          title: 'No fue posible crear la familia',
          text: error?.error?.message ?? 'Verifica el nombre e inténtalo nuevamente.',
          icon: 'error',
        });
      },
    });
  }

  obtenerCategorias(): void {
    this.loadingCategorias.set(true);

    this.categoriasService.getAll().subscribe({
      next: (response) => {
        const categoriasActivas = response.data.filter(
          (categoria) => categoria.estado || categoria.id === this.form.controls.categoriaProductoId.value,
        );

        this.categorias.set(categoriasActivas);
        this.categoriasCargadas.set(true);

        this.loadingCategorias.set(false);
        this.actualizarValidacionesCarnicas();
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

    if (this.loading() || this.loadingCategorias() || !this.categoriasCargadas()) {
      return;
    }

    this.loading.set(true);
    this.erroresGuardado.set([]);

    const value = this.form.getRawValue();

    const body: CreateProducto = {
      nombre: value.nombre.trim(),

      descripcion: value.descripcion.trim(),

      tipoProducto: value.tipoProducto,

      categoriaProductoId: value.categoriaProductoId,

      unidadMedidaId: value.unidadMedidaId,

      condicionTermicaId: this.esCategoriaCarnica() ? value.condicionTermicaId : null,

      familiaMpCarnicaId: this.esCategoriaCarnica() ? value.familiaMpCarnicaId : null,

      estado: value.estado,
    };

    const request = this.editando
      ? this.service.update(this.producto!.id, body as UpdateProducto)
      : this.service.create(body);

    this.form.disable({ emitEvent: false });
    request
      .pipe(
        finalize(() => {
          this.loading.set(false);
          this.form.enable({ emitEvent: false });
        }),
      )
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (error) => {
          const detalles = Array.isArray(error?.error?.errors)
            ? error.error.errors
                .map((e: { msg?: string }) => e.msg)
                .filter((mensaje: unknown): mensaje is string => typeof mensaje === 'string')
            : [];
          this.erroresGuardado.set([
            ...new Set<string>([
              error?.error?.message ||
                (error?.status === 0
                  ? 'No hay conexión con el servidor. Intenta guardar de nuevo.'
                  : 'No fue posible guardar el producto.'),
              ...detalles,
            ]),
          ]);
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
