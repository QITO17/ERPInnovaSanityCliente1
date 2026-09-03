import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';

import { ApiErrorResponse } from '../../../../../../core/interfaces/api-response.interface';
import { BodegaService } from '../../../../../maestros/pages/bodegas/services/bodega';
import { CategoriaProductoService } from '../../../../../maestros/pages/categoria-productos/services/categoria-producto';
import { LugarAreaService } from '../../../../../maestros/pages/lugar-area/services/lugar-area';
import {
  Bodega,
  CategoriaProducto,
  CondicionAmbientalPayload,
  CrearRecepcionPayload,
  DetalleRecepcionPayload,
  LugarArea,
  Producto,
  Proveedor,
  Recepcion,
  TipoRecepcion,
  UnidadMedida,
  VerificacionRecepcionPayload,
} from '../../../../models/recepcion.model';
import { RecepcionService } from '../../../../services/recepcion';

type DetalleForm = FormGroup<{
  productoId: FormControl<string>;
  unidadMedidaId: FormControl<string>;
  cantidadSolicitada: FormControl<number | null>;
  cantidadRecibida: FormControl<number | null>;
  fechaVencimiento: FormControl<string>;
  loteProveedor: FormControl<string>;
  observaciones: FormControl<string>;
}>;

@Component({
  selector: 'app-recepcion-form-dialog',
  standalone: true,
  templateUrl: './recepcion-form-dialog.html',
  styleUrl: './recepcion-form-dialog.scss',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatCheckboxModule,
  ],
})
export class RecepcionFormDialog implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<RecepcionFormDialog>);
  private readonly service = inject(RecepcionService);
  private readonly bodegaService = inject(BodegaService);
  private readonly lugarAreaService = inject(LugarAreaService);
  private readonly categoriaService = inject(CategoriaProductoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly loadingCatalogos = signal(true);

  proveedores: Proveedor[] = [];
  proveedoresFiltrados: Proveedor[] = [];
  productos: Producto[] = [];
  productosFiltrados: Producto[] = [];
  unidadesMedida: UnidadMedida[] = [];
  bodegas: Bodega[] = [];
  lugaresArea: LugarArea[] = [];
  categorias: CategoriaProducto[] = [];

  readonly tiposRecepcion: ReadonlyArray<{ value: TipoRecepcion; label: string }> = [
    { value: 'MATERIA_PRIMA', label: 'Materia prima' },
    { value: 'FORANEO', label: 'Foráneo' },
  ];

  readonly form = this.fb.group({
    tipoRecepcion: this.fb.nonNullable.control<TipoRecepcion>('MATERIA_PRIMA', [
      Validators.required,
    ]),
    fechaRecepcion: this.fb.nonNullable.control('', [Validators.required]),
    proveedorId: this.fb.nonNullable.control('', [Validators.required]),
    bodegaId: this.fb.nonNullable.control('', [Validators.required]),
    lugarAreaId: this.fb.control<string | null>(null),
    observaciones: this.fb.nonNullable.control('', [Validators.maxLength(5000)]),
    detalles: this.fb.array<DetalleForm>([], [Validators.required, Validators.minLength(1)]),
    verificacion: this.fb.nonNullable.group({
      certificadoCalidad: this.fb.nonNullable.control(false),
      plagas: this.fb.nonNullable.control(false),
      rotuladoCorrecto: this.fb.nonNullable.control(false),
      condicionesEmbalaje: this.fb.nonNullable.control(false),
      aparienciaColorTextura: this.fb.nonNullable.control(false),
      empaqueEmbalaje: this.fb.nonNullable.control(false),
      olor: this.fb.nonNullable.control(false),
    }),
    condicionAmbiental: this.fb.group({
      sensorCava: this.fb.nonNullable.control('', [Validators.maxLength(150)]),
      temperaturaCava: this.fb.control<number | null>(null),
      desinfectanteArea: this.fb.nonNullable.control('', [Validators.maxLength(150)]),
      observaciones: this.fb.nonNullable.control('', [Validators.maxLength(2000)]),
    }),
  });

  get detalles(): FormArray<DetalleForm> {
    return this.form.controls.detalles;
  }

  get esMateriaPrima(): boolean {
    return this.form.controls.tipoRecepcion.value === 'MATERIA_PRIMA';
  }

  get esForaneo(): boolean {
    return this.form.controls.tipoRecepcion.value === 'FORANEO';
  }

  ngOnInit(): void {
    this.agregarDetalle();
    this.aplicarReglasTipo(this.form.controls.tipoRecepcion.value);

    this.form.controls.tipoRecepcion.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((tipo) => this.aplicarReglasTipo(tipo));

    this.cargarCatalogos();
  }

  private cargarCatalogos(): void {
    this.loadingCatalogos.set(true);

    forkJoin({
      proveedores: this.service.getProveedores(),
      productos: this.service.getProductos(),
      unidades: this.service.getUnidadesMedida(),
      bodegas: this.bodegaService.getAll(),
      lugaresArea: this.lugarAreaService.getAll(),
      categorias: this.categoriaService.getAll(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ proveedores, productos, unidades, bodegas, lugaresArea, categorias }) => {
          this.proveedores = (proveedores.data ?? []).filter((item) => item.estado);
          this.proveedoresFiltrados = [...this.proveedores];
          this.productos = (productos.data ?? []).filter((item) => item.estado);
          this.productosFiltrados = [...this.productos];
          this.unidadesMedida = (unidades.data ?? []).filter((item) => item.estado);
          this.bodegas = (bodegas.data ?? []).filter((item) => item.estado);
          this.lugaresArea = (lugaresArea.data ?? []).filter((item: LugarArea) => item.estado);
          this.categorias = categorias.data ?? [];
          this.actualizarValidadoresCatalogo();
          this.loadingCatalogos.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.loadingCatalogos.set(false);
          this.mostrarErrorHttp(error, 'No fue posible cargar los catálogos de recepción.');
        },
      });
  }

  private actualizarValidadoresCatalogo(): void {
    this.form.controls.proveedorId.setValidators([
      Validators.required,
      this.seleccionCatalogoValidator(() => this.proveedores),
    ]);
    this.form.controls.proveedorId.updateValueAndValidity({ emitEvent: false });
    this.form.controls.bodegaId.setValidators([
      Validators.required,
      this.seleccionCatalogoValidator(() => this.bodegas),
    ]);
    this.form.controls.bodegaId.updateValueAndValidity({ emitEvent: false });
    this.form.controls.lugarAreaId.setValidators([
      this.seleccionCatalogoValidator(() => this.lugaresArea),
    ]);
    this.form.controls.lugarAreaId.updateValueAndValidity({ emitEvent: false });

    this.detalles.controls.forEach((detalle) => this.configurarValidadoresDetalle(detalle));
  }

  private seleccionCatalogoValidator(
    catalogo: () => ReadonlyArray<{ id: string }>,
  ): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) {
        return null;
      }

      return catalogo().some((item) => item.id === control.value)
        ? null
        : { catalogSelection: true };
    };
  }

  private optionalPositiveValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (value === null || value === undefined) {
        return null;
      }
      return Number(value) > 0 ? null : { positive: true };
    };
  }

  private requiredPositiveValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (control.value === null || control.value === undefined) return null;
      return Number(control.value) > 0 ? null : { positive: true };
    };
  }

  private optionalDateValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      return /^\d{4}-\d{2}-\d{2}$/.test(String(control.value))
        && !Number.isNaN(new Date(`${control.value}T00:00:00`).getTime())
        ? null
        : { date: true };
    };
  }

  agregarDetalle(): void {
    if (this.loading()) {
      return;
    }

    const detalle = this.fb.group({
      productoId: this.fb.nonNullable.control('', [Validators.required]),
      unidadMedidaId: this.fb.nonNullable.control('', [Validators.required]),
      cantidadSolicitada: this.fb.control<number | null>(null, [this.optionalPositiveValidator()]),
      cantidadRecibida: this.fb.control<number | null>(null, [
        Validators.required,
        this.requiredPositiveValidator(),
      ]),
      fechaVencimiento: this.fb.nonNullable.control('', [this.optionalDateValidator()]),
      loteProveedor: this.fb.nonNullable.control('', [
        Validators.required,
        Validators.maxLength(100),
      ]),
      observaciones: this.fb.nonNullable.control('', [Validators.maxLength(2000)]),
    });

    this.detalles.push(detalle);
    this.configurarValidadoresDetalle(detalle);
  }

  eliminarDetalle(index: number): void {
    if (this.loading() || index < 0 || index >= this.detalles.length) {
      return;
    }

    if (this.detalles.length === 1) {
      void Swal.fire({
        title: 'Producto requerido',
        text: 'La recepción debe conservar al menos un producto.',
        icon: 'warning',
      });
      return;
    }

    this.detalles.removeAt(index);
  }

  private configurarValidadoresDetalle(detalle: DetalleForm): void {
    detalle.controls.productoId.setValidators([
      Validators.required,
      this.seleccionCatalogoValidator(() => this.productos),
    ]);
    detalle.controls.unidadMedidaId.setValidators([
      Validators.required,
      this.seleccionCatalogoValidator(() => this.unidadesMedida),
    ]);

    detalle.controls.loteProveedor.setValidators([
      Validators.required,
      Validators.maxLength(100),
    ]);

    detalle.controls.productoId.updateValueAndValidity({ emitEvent: false });
    detalle.controls.unidadMedidaId.updateValueAndValidity({ emitEvent: false });
    detalle.controls.loteProveedor.updateValueAndValidity({ emitEvent: false });
  }

  private aplicarReglasTipo(tipo: TipoRecepcion): void {
    if (tipo === 'MATERIA_PRIMA') {
      this.form.controls.verificacion.controls.aparienciaColorTextura.setValue(false);
      this.form.controls.verificacion.controls.empaqueEmbalaje.setValue(false);
      this.form.controls.verificacion.controls.olor.setValue(false);
      this.form.controls.condicionAmbiental.reset({
        sensorCava: '',
        temperaturaCava: null,
        desinfectanteArea: '',
        observaciones: '',
      });
    }

  }

  filtrarProveedores(event: Event): void {
    const term = (event.target as HTMLInputElement).value.trim().toLowerCase();
    this.proveedoresFiltrados = this.proveedores.filter((proveedor) =>
      `${proveedor.razonSocial} ${proveedor.numeroDocumento}`.toLowerCase().includes(term),
    );
  }

  filtrarProductos(event: Event): void {
    const term = (event.target as HTMLInputElement).value.trim().toLowerCase();
    this.productosFiltrados = this.productos.filter((producto) =>
      `${producto.codigo} ${producto.nombre}`.toLowerCase().includes(term),
    );
  }

  onProductoSeleccionado(index: number): void {
    const detalle = this.detalles.at(index);
    const producto = this.productos.find((item) => item.id === detalle.controls.productoId.value);

    if (producto && this.unidadesMedida.some((unidad) => unidad.id === producto.unidadMedidaId)) {
      detalle.controls.unidadMedidaId.setValue(producto.unidadMedidaId);
      detalle.controls.unidadMedidaId.markAsTouched();
    }
  }

  obtenerClasificacionProducto(producto: Producto | undefined): string {
    const clasificacion = producto?.categoriaProducto?.clasificacionMp
      ?? this.categorias.find((categoria) => categoria.id === producto?.categoriaProductoId)?.clasificacionMp
      ?? null;
    if (clasificacion === 'PERECEDERA') return 'MP Perecedera';
    if (clasificacion === 'NO_PERECEDERA') return 'MP No perecedera';
    return 'No aplica';
  }

  obtenerCategoriaProducto(producto: Producto | undefined): string {
    return producto?.categoriaProducto?.nombre
      ?? this.categorias.find((categoria) => categoria.id === producto?.categoriaProductoId)?.nombre
      ?? 'Sin categoría';
  }

  productoSeleccionado(index: number): Producto | undefined {
    return this.productos.find((item) => item.id === this.detalles.at(index).controls.productoId.value);
  }

  construirPayload(): CrearRecepcionPayload {
    const value = this.form.getRawValue();
    const detalles: DetalleRecepcionPayload[] = value.detalles.map((detalle) => {
      const base: DetalleRecepcionPayload = {
        productoId: detalle.productoId,
        unidadMedidaId: detalle.unidadMedidaId,
        cantidadSolicitada:
          detalle.cantidadSolicitada === null ? null : Number(detalle.cantidadSolicitada),
        cantidadRecibida: Number(detalle.cantidadRecibida),
        loteProveedor: detalle.loteProveedor.trim(),
        fechaVencimiento: detalle.fechaVencimiento || null,
        observaciones: detalle.observaciones.trim() || null,
      };

      return base;
    });

    const verificacionBase: VerificacionRecepcionPayload = {
      certificadoCalidad: value.verificacion.certificadoCalidad,
      plagas: value.verificacion.plagas,
      rotuladoCorrecto: value.verificacion.rotuladoCorrecto,
      condicionesEmbalaje: value.verificacion.condicionesEmbalaje,
    };

    const payload: CrearRecepcionPayload = {
      tipoRecepcion: value.tipoRecepcion,
      fechaRecepcion: value.fechaRecepcion,
      proveedorId: value.proveedorId,
      bodegaId: value.bodegaId,
      lugarAreaId: value.lugarAreaId || null,
      observaciones: value.observaciones.trim() || null,
      detalles,
      verificacion: verificacionBase,
    };

    if (value.tipoRecepcion === 'FORANEO') {
      payload.verificacion = {
        ...verificacionBase,
        aparienciaColorTextura: value.verificacion.aparienciaColorTextura,
        empaqueEmbalaje: value.verificacion.empaqueEmbalaje,
        olor: value.verificacion.olor,
      };

      const condicion: CondicionAmbientalPayload = {
        sensorCava: value.condicionAmbiental.sensorCava.trim() || null,
        temperaturaCava:
          value.condicionAmbiental.temperaturaCava === null
            ? null
            : Number(value.condicionAmbiental.temperaturaCava),
        desinfectanteArea: value.condicionAmbiental.desinfectanteArea.trim() || null,
        observaciones: value.condicionAmbiental.observaciones.trim() || null,
      };
      payload.condicionAmbiental = condicion;
    }

    return payload;
  }

  guardar(): void {
    if (this.loading()) {
      return;
    }

    this.limpiarErroresServidor(this.form);
    this.form.markAllAsTouched();

    if (this.detalles.length === 0) {
      void Swal.fire({
        title: 'Productos requeridos',
        text: 'Debes agregar al menos un producto a la recepción.',
        icon: 'warning',
      });
      return;
    }

    if (this.form.invalid) {
      void Swal.fire({
        title: 'Formulario incompleto',
        text: 'Revisa los campos obligatorios o inválidos antes de continuar.',
        icon: 'warning',
      });
      return;
    }

    this.loading.set(true);
    const payload = this.construirPayload();

    this.service
      .create(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.loading.set(false);
          void Swal.fire({
            title: 'Recepción creada',
            text: response.message || 'La recepción fue creada correctamente.',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false,
          });
          this.dialogRef.close(response.data as Recepcion);
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.mostrarErrorHttp(error, 'No fue posible crear la recepción.');
        },
      });
  }

  private mostrarErrorHttp(error: HttpErrorResponse, fallback: string): void {
    const body = error.error as ApiErrorResponse | null;

    if (error.status === 422 && Array.isArray(body?.errors) && body.errors.length) {
      body.errors.forEach((item) => {
        if (item.path) {
          this.aplicarErrorServidor(item.path, item.msg);
        }
      });
    }

    const defaultByStatus: Record<number, string> = {
      400: 'La solicitud contiene datos incorrectos.',
      401: 'La sesión expiró o no es válida. Inicia sesión nuevamente.',
      403: 'No tienes permisos para realizar esta acción.',
      404: 'El registro solicitado no existe o fue eliminado.',
      409: 'La operación entra en conflicto con el estado actual de la recepción.',
      422: 'Revisa los datos enviados.',
      500: 'Ocurrió un error interno en el servidor.',
    };

    const detalleErrores = this.formatearErroresApi(body?.errors);
    void Swal.fire({
      title: error.status === 422 ? 'Validación' : 'No fue posible completar la operación',
      text: [body?.message ?? defaultByStatus[error.status] ?? fallback, detalleErrores]
        .filter(Boolean)
        .join('\n'),
      icon: error.status === 422 ? 'warning' : 'error',
    });
  }

  private formatearErroresApi(errors: ApiErrorResponse['errors']): string {
    if (Array.isArray(errors)) return errors.map((item) => item.msg).filter(Boolean).join('\n');
    if (!errors) return '';
    return Object.entries(errors).map(([field, value]) =>
      `${field}: ${typeof value === 'string' ? value : JSON.stringify(value)}`,
    ).join('\n');
  }

  private aplicarErrorServidor(path: string, message: string): void {
    const normalized = path.replace(/\[(\d+)\]/g, '.$1');
    const control = this.form.get(normalized);
    if (!control) {
      return;
    }

    control.setErrors({ ...control.errors, server: message });
    control.markAsTouched();
  }

  private limpiarErroresServidor(control: AbstractControl): void {
    if (control instanceof FormGroup || control instanceof FormArray) {
      Object.values(control.controls).forEach((child) => this.limpiarErroresServidor(child));
      return;
    }

    if (control.errors?.['server']) {
      const { server: _server, ...remaining } = control.errors;
      control.setErrors(Object.keys(remaining).length ? remaining : null);
    }
  }

  errorControl(control: AbstractControl): string | null {
    if (!(control.touched || control.dirty) || !control.errors) {
      return null;
    }
    if (typeof control.errors['server'] === 'string') {
      return control.errors['server'] as string;
    }
    if (control.errors['required']) {
      return 'Este campo es obligatorio.';
    }
    if (control.errors['catalogSelection']) {
      return 'Selecciona un registro válido del catálogo.';
    }
    if (control.errors['min'] || control.errors['positive']) {
      return 'El valor debe ser mayor que cero.';
    }
    if (control.errors['maxlength']) {
      return 'El texto supera la longitud permitida.';
    }
    if (control.errors['date']) {
      return 'Ingresa una fecha válida.';
    }
    return 'Valor inválido.';
  }

  cancelar(): void {
    if (!this.loading()) {
      this.dialogRef.close(null);
    }
  }
}
