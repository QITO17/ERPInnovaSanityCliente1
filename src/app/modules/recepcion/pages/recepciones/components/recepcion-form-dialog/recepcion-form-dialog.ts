import { Component, OnInit, afterNextRender, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDividerModule } from '@angular/material/divider';
import Swal from 'sweetalert2';
import { RecepcionService } from '../../../../services/recepcion';

import {
  Recepcion,
  CreateRecepcion,
  UpdateRecepcion,
  EstadoRecepcion,
  DetalleRecepcion,
  TemperaturaRecepcion,
  Proveedor,
  Bodega,
  LugarArea,
  UnidadMedida,
  Producto,
} from '../../../../models/recepcion.model';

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
    MatDividerModule,
  ],
})
export class RecepcionFormDialog implements OnInit {
  // ============================================================
  // DEPENDENCIAS
  // ============================================================

  private readonly fb = inject(FormBuilder);

  private readonly dialogRef = inject(MatDialogRef<RecepcionFormDialog>);

  private readonly service = inject(RecepcionService);

  readonly recepcion = inject<Recepcion | null>(MAT_DIALOG_DATA);

  readonly loading = signal(false);

  proveedores: Proveedor[] = [];
  bodegas: Bodega[] = [];
  lugaresAreas: LugarArea[] = [];
  productos: Producto[] = [];
  unidadesMedida: UnidadMedida[] = [];
  // ============================================================
  // ESTADOS DE RECEPCIÓN
  // ============================================================

  readonly estados: EstadoRecepcion[] = ['PENDIENTE', 'RECIBIDA', 'RECHAZADA', 'ANULADA'];

  // ============================================================
  // FORMULARIO
  // ============================================================

  readonly form = this.fb.nonNullable.group({
    // ==========================================================
    // INFORMACIÓN GENERAL
    // ==========================================================

    numero: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(2),
      Validators.maxLength(50),
    ]),

    fechaRecepcion: this.fb.nonNullable.control('', [Validators.required]),

    proveedorId: this.fb.nonNullable.control('', [Validators.required]),

    bodegaId: this.fb.nonNullable.control(''),

    lugarAreaId: this.fb.nonNullable.control(''),

    estado: this.fb.nonNullable.control<EstadoRecepcion>('PENDIENTE', [Validators.required]),

    observaciones: this.fb.nonNullable.control('', [Validators.maxLength(2000)]),

    usuarioRecepcionId: this.fb.nonNullable.control(''),

    // ==========================================================
    // PRODUCTOS / DETALLES
    // ==========================================================

    detalles: this.fb.array([]),

    // ==========================================================
    // VERIFICACIÓN
    // ==========================================================

    verificacion: this.fb.nonNullable.group({
      certificadoCalidad: this.fb.nonNullable.control(false),

      plagas: this.fb.nonNullable.control(false),

      rotuladoCorrecto: this.fb.nonNullable.control(false),

      condicionesEmbalaje: this.fb.nonNullable.control(false),

      aparienciaColorTextura: this.fb.nonNullable.control(false),

      empaqueEmbalaje: this.fb.nonNullable.control(false),

      olor: this.fb.nonNullable.control(false),
    }),

    // ==========================================================
    // TEMPERATURAS
    // ==========================================================

    temperaturas: this.fb.array([]),

    // ==========================================================
    // CONDICIÓN AMBIENTAL
    // ==========================================================

    condicionAmbiental: this.fb.nonNullable.group({
      temperatura: this.fb.control<number | null>(null),

      desinfeccionRealizada: this.fb.nonNullable.control(false),

      productoDesinfeccion: this.fb.nonNullable.control('', [Validators.maxLength(150)]),

      concentracionDesinfeccion: this.fb.nonNullable.control('', [Validators.maxLength(100)]),

      observaciones: this.fb.nonNullable.control('', [Validators.maxLength(1000)]),
    }),

    // ==========================================================
    // RESULTADO
    // ==========================================================

    resultado: this.fb.nonNullable.group({
      resultado: this.fb.nonNullable.control('ACEPTADO', [Validators.required]),

      observaciones: this.fb.nonNullable.control('', [Validators.maxLength(1000)]),

      fechaDecision: this.fb.nonNullable.control(''),
    }),
  });

  // ============================================================
  // GETTERS
  // ============================================================

  get editando(): boolean {
    return !!this.recepcion;
  }

  get titulo(): string {
    return this.editando ? 'Editar recepción' : 'Nueva recepción';
  }

  get subtitulo(): string {
    return this.editando
      ? 'Actualiza la información de la recepción.'
      : 'Registra una nueva recepción.';
  }

  // ============================================================
  // FORM ARRAY DE DETALLES
  // ============================================================

  get detalles(): FormArray {
    return this.form.controls.detalles;
  }

  // ============================================================
  // FORM ARRAY DE TEMPERATURAS
  // ============================================================

  get temperaturas(): FormArray {
    return this.form.controls.temperaturas;
  }

  // ============================================================
  // INICIALIZACIÓN
  // ============================================================

  ngOnInit(): void {
    
    this.cargarCatalogos();
    
    if (this.recepcion) {
      this.cargarRecepcion();
    } else {
      this.agregarDetalle();
    }
  }

  buscarProveedores(search: string): void {
    console.log('Me ejecure');
    this.service.getProveedores(search).subscribe({
      next: (response) => {
        console.log('XD 3', response);

        this.proveedores = response.data ?? [];
      },
      error: (error) => {
        console.error('Error buscando proveedores:', error);
        this.proveedores = [];
      },
    });
  }

  buscarBodegas(search: string): void {
    this.service.getBodegas(search).subscribe({
      next: (response) => {
        console.log('XD 3', response);

        this.bodegas = response.data ?? [];
      },
      error: (error) => {
        console.error('Error buscando bodegas:', error);
        this.bodegas = [];
      },
    });
  }

  buscarLugaresAreas(search: string): void {
    this.service.getLugaresAreas(search).subscribe({
      next: (response) => {
        console.log('XD 3', response);

        this.lugaresAreas = response.data ?? [];
      },
      error: (error) => {
        console.error('Error buscando lugares/áreas:', error);
        this.lugaresAreas = [];
      },
    });
  }

  buscarProductos(search: string): void {
    this.service.getProductos(search).subscribe({
      next: (response) => {
        console.log('XD 3', response);

        this.productos = response.data ?? [];
      },
      error: (error) => {
        console.error('Error buscando productos:', error);
        this.productos = [];
      },
    });
  }

  buscarUnidadesMedida(search: string): void {
    this.service.getUnidadesMedida(search).subscribe({
      next: (response) => {
        console.log('XD 3', response);
        this.unidadesMedida = response.data ?? [];
      },
      error: (error) => {
        console.error('Error buscando unidadesMedida:', error);
        this.unidadesMedida = [];
      },
    });
  }

  cargarCatalogos(): void {
    this.buscarProveedores('');
    this.buscarBodegas('');
    this.buscarLugaresAreas('');
    this.buscarProductos('');
    this.buscarUnidadesMedida('');
  }

  onBuscarProveedor(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.buscarProveedores(input.value);
  }
  onBuscarBodega(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.buscarBodegas(input.value);
  }
  onBuscarLugarArea(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.buscarLugaresAreas(input.value);
  }
  onBuscarProducto(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.buscarProductos(input.value);
  }
  onBuscarUnidadMedida(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.buscarUnidadesMedida(input.value);
  }
  // ============================================================
  // CARGAR RECEPCIÓN PARA EDICIÓN
  // ============================================================

  private cargarRecepcion(): void {
    const recepcion = this.recepcion;

    if (!recepcion) {
      return;
    }

    // ==========================================================
    // INFORMACIÓN GENERAL
    // ==========================================================

    this.form.patchValue({
      numero: recepcion.numero,

      fechaRecepcion: this.formatearFechaParaInput(recepcion.fechaRecepcion),

      proveedorId: recepcion.proveedorId,

      bodegaId: recepcion.bodegaId ?? '',

      lugarAreaId: recepcion.lugarAreaId ?? '',

      estado: this.normalizarEstado(recepcion.estado),

      observaciones: recepcion.observaciones ?? '',

      usuarioRecepcionId: recepcion.usuarioRecepcionId ?? '',
    });

    // ==========================================================
    // VERIFICACIÓN
    // ==========================================================

    if (recepcion.verificacion) {
      this.form.controls.verificacion.patchValue({
        certificadoCalidad: recepcion.verificacion.certificadoCalidad ?? false,

        plagas: recepcion.verificacion.plagas ?? false,

        rotuladoCorrecto: recepcion.verificacion.rotuladoCorrecto ?? false,

        condicionesEmbalaje: recepcion.verificacion.condicionesEmbalaje ?? false,

        aparienciaColorTextura: recepcion.verificacion.aparienciaColorTextura ?? false,

        empaqueEmbalaje: recepcion.verificacion.empaqueEmbalaje ?? false,

        olor: recepcion.verificacion.olor ?? false,
      });
    }

    // ==========================================================
    // CONDICIÓN AMBIENTAL
    // ==========================================================

    if (recepcion.condicionAmbiental) {
      this.form.controls.condicionAmbiental.patchValue({
        temperatura: recepcion.condicionAmbiental.temperatura ?? null,

        desinfeccionRealizada: recepcion.condicionAmbiental.desinfeccionRealizada ?? false,

        productoDesinfeccion: recepcion.condicionAmbiental.productoDesinfeccion ?? '',

        concentracionDesinfeccion: recepcion.condicionAmbiental.concentracionDesinfeccion ?? '',

        observaciones: recepcion.condicionAmbiental.observaciones ?? '',
      });
    }

    // ==========================================================
    // RESULTADO
    // ==========================================================

    if (recepcion.resultado) {
      this.form.controls.resultado.patchValue({
        resultado: recepcion.resultado.resultado,

        observaciones: recepcion.resultado.observaciones ?? '',

        fechaDecision: recepcion.resultado.fechaDecision
          ? this.formatearFechaParaInput(recepcion.resultado.fechaDecision)
          : '',
      });
    }

    // ==========================================================
    // DETALLES / PRODUCTOS
    // ==========================================================

    this.detalles.clear();

    if (recepcion.detalles && recepcion.detalles.length > 0) {
      recepcion.detalles.forEach((detalle) => {
        this.agregarDetalle(detalle);
      });
    } else {
      this.agregarDetalle();
    }

    // ==========================================================
    // TEMPERATURAS
    // ==========================================================

    this.temperaturas.clear();

    if (recepcion.temperaturas && recepcion.temperaturas.length > 0) {
      recepcion.temperaturas.forEach((temperatura) => {
        this.agregarTemperatura(temperatura);
      });
    }
  }

  // ============================================================
  // NORMALIZAR ESTADO
  // ============================================================

  private normalizarEstado(estado?: string): EstadoRecepcion {
    switch (estado?.toUpperCase()) {
      case 'RECIBIDA':
        return 'RECIBIDA';

      case 'RECHAZADA':
        return 'RECHAZADA';

      case 'ANULADA':
        return 'ANULADA';

      case 'PENDIENTE':
      default:
        return 'PENDIENTE';
    }
  }

  // ============================================================
  // FORMATEAR FECHA
  // ============================================================

  private formatearFechaParaInput(fecha?: string | null): string {
    if (!fecha) {
      return '';
    }

    // Si ya viene como YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      return fecha;
    }

    const date = new Date(fecha);

    if (Number.isNaN(date.getTime())) {
      return fecha.substring(0, 10);
    }

    return date.toISOString().substring(0, 10);
  }

  // ============================================================
  // AGREGAR PRODUCTO
  // ============================================================

  agregarDetalle(detalle?: DetalleRecepcion): void {
    const grupo = this.fb.nonNullable.group({
      // ------------------------------------------------------
      // PRODUCTO
      // ------------------------------------------------------

      productoId: this.fb.nonNullable.control(detalle?.productoId ?? '', [Validators.required]),

      // ------------------------------------------------------
      // UNIDAD DE MEDIDA
      // ------------------------------------------------------

      unidadMedidaId: this.fb.nonNullable.control(detalle?.unidadMedidaId ?? '', [
        Validators.required,
      ]),

      // ------------------------------------------------------
      // CANTIDAD
      // ------------------------------------------------------

      cantidad: this.fb.control<number | null>(detalle?.cantidad ?? null, [
        Validators.required,
        Validators.min(0.01),
      ]),

      // ------------------------------------------------------
      // LOTE
      // ------------------------------------------------------

      lote: this.fb.nonNullable.control(detalle?.lote ?? '', [Validators.maxLength(100)]),

      // ------------------------------------------------------
      // FECHA VENCIMIENTO
      // ------------------------------------------------------

      fechaVencimiento: this.fb.nonNullable.control(
        detalle?.fechaVencimiento ? this.formatearFechaParaInput(detalle.fechaVencimiento) : '',
      ),

      // ------------------------------------------------------
      // OBSERVACIONES
      // ------------------------------------------------------

      observaciones: this.fb.nonNullable.control(detalle?.observaciones ?? '', [
        Validators.maxLength(500),
      ]),
    });

    // ==========================================================
    // AQUÍ SE AGREGA EL PRODUCTO AL FORM ARRAY
    // ==========================================================

    this.detalles.push(grupo);
  }

  // ============================================================
  // ELIMINAR PRODUCTO
  // ============================================================

  eliminarDetalle(index: number): void {
    if (index < 0 || index >= this.detalles.length) {
      return;
    }

    // Siempre debe quedar mínimo
    // un producto.

    if (this.detalles.length === 1) {
      Swal.fire({
        title: 'Producto requerido',

        text: 'La recepción debe tener al menos un producto.',

        icon: 'warning',
      });

      return;
    }

    this.detalles.removeAt(index);
  }

  // ============================================================
  // AGREGAR TEMPERATURA
  // ============================================================

  agregarTemperatura(temperatura?: TemperaturaRecepcion): void {
    const grupo = this.fb.nonNullable.group({
      // ------------------------------------------------------
      // PRODUCTO
      // ------------------------------------------------------

      productoId: this.fb.nonNullable.control(temperatura?.productoId ?? '', [Validators.required]),

      // ------------------------------------------------------
      // TEMPERATURA
      // ------------------------------------------------------

      temperatura: this.fb.control<number | null>(temperatura?.temperatura ?? null, [
        Validators.required,
      ]),

      // ------------------------------------------------------
      // HORA
      // ------------------------------------------------------

      hora: this.fb.nonNullable.control(temperatura?.hora ?? ''),

      // ------------------------------------------------------
      // OBSERVACIONES
      // ------------------------------------------------------

      observaciones: this.fb.nonNullable.control(temperatura?.observaciones ?? '', [
        Validators.maxLength(500),
      ]),
    });

    this.temperaturas.push(grupo);
  }

  // ============================================================
  // ELIMINAR TEMPERATURA
  // ============================================================

  eliminarTemperatura(index: number): void {
    if (index < 0 || index >= this.temperaturas.length) {
      return;
    }

    this.temperaturas.removeAt(index);
  }

  // ============================================================
  // GUARDAR
  // ============================================================

  guardar(): void {
    console.log('HOLA')
    if (this.loading()) {
      return;
    }
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      Swal.fire({
        title: 'Formulario incompleto',

        text: 'Verifica los campos obligatorios antes de continuar.',

        icon: 'warning',
      });

      return;
    }

    if (this.detalles.length === 0) {
      Swal.fire({
        title: 'Productos requeridos',

        text: 'Debes agregar al menos un producto a la recepción.',

        icon: 'warning',
      });

      return;
    }

    for (let i = 0; i < this.detalles.length; i++) {
      const detalle = this.detalles.at(i);

      if (detalle.invalid) {
        Swal.fire({
          title: 'Producto incompleto',

          text: `Verifica la información del producto #${i + 1}.`,

          icon: 'warning',
        });

        return;
      }
    }

    this.loading.set(true);

    const value = this.form.getRawValue();

    const body: CreateRecepcion = {
      numero: value.numero.trim(),

      fechaRecepcion: value.fechaRecepcion,

      proveedorId: value.proveedorId,

      bodegaId: value.bodegaId.trim() || null,

      lugarAreaId: value.lugarAreaId.trim() || null,

      estado: value.estado,

      observaciones: value.observaciones.trim() || null,

      usuarioRecepcionId: value.usuarioRecepcionId.trim() || null,
    };

    // ==========================================================
    // CREAR / ACTUALIZAR
    // ==========================================================

    const request = this.editando
      ? this.service.update(this.recepcion!.id, body as UpdateRecepcion)
      : this.service.create(body);

    // ==========================================================
    // RESPUESTA
    // ==========================================================

    request.subscribe({
      next: (response) => {
        this.loading.set(false);

        Swal.fire({
          title: this.editando ? 'Recepción actualizada' : 'Recepción creada',

          text:
            response.message ??
            (this.editando
              ? 'La recepción fue actualizada correctamente.'
              : 'La recepción fue creada correctamente.'),

          icon: 'success',

          timer: 1800,

          showConfirmButton: false,
        });

        this.dialogRef.close(true);
      },

      error: (error) => {
        this.loading.set(false);

        console.error('Error guardando recepción:', error);

        Swal.fire({
          title: 'Error',

          text: error?.error?.message ?? 'No fue posible guardar la recepción.',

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

  campoInvalido(campo: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[campo];

    return control.invalid && (control.touched || control.dirty);
  }

  // ============================================================
  // VALIDACIÓN DE DETALLE
  // ============================================================

  detalleInvalido(index: number, campo: string): boolean {
    const detalle = this.detalles.at(index);

    const control = detalle.get(campo);

    if (!control) {
      return false;
    }

    return control.invalid && (control.touched || control.dirty);
  }

  // ============================================================
  // VALIDACIÓN DE TEMPERATURA
  // ============================================================

  temperaturaInvalida(index: number, campo: string): boolean {
    const temperatura = this.temperaturas.at(index);

    const control = temperatura.get(campo);

    if (!control) {
      return false;
    }

    return control.invalid && (control.touched || control.dirty);
  }
}
