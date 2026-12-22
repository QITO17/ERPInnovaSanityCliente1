import { tonoEstado, textoEstado } from '../../../../shared/estado';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, tap } from 'rxjs';
import Swal from 'sweetalert2';

import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { SessionService } from '../../../../core/auth/session.service';
import { ApiErrorResponse } from '../../../../core/interfaces/api-response.interface';
import { BodegaService } from '../../../maestros/pages/bodegas/services/bodega';
import { CategoriaProductoService } from '../../../maestros/pages/categoria-productos/services/categoria-producto';
import {
  ActualizarRecepcionPayload,
  AccionMejoraRecepcion,
  Bodega,
  CampoVerificacion,
  CategoriaProducto,
  CondicionAmbientalPayload,
  CondicionTermicaConfigurada,
  DetalleRecepcion,
  DetalleRecepcionPayload,
  DocumentoRecepcion,
  DecisionAccionMejora,
  Producto,
  Proveedor,
  Recepcion,
  RecepcionProducto,
  RecepcionVehiculo,
  RecepcionVehiculoPayload,
  ResultadoRecepcionPayload,
  TemperaturaRecepcion,
  TemperaturaRecepcionPayload,
  UnidadMedida,
  Vehiculo,
  VerificacionRecepcionPayload,
} from '../../models/recepcion.model';
import { RecepcionService } from '../../services/recepcion';

type DetalleForm = FormGroup<{
  id: FormControl<string | null>;
  bodegaId: FormControl<string>;
  productoId: FormControl<string>;
  unidadMedidaId: FormControl<string>;
  cantidadSolicitada: FormControl<number | null>;
  cantidadRecibida: FormControl<number | null>;
  costoUnitario: FormControl<number | null>;
  fechaVencimiento: FormControl<string>;
  loteProveedor: FormControl<string>;
  observaciones: FormControl<string>;
}>;

type VehiculoForm = FormGroup<{
  id: FormControl<string | null>;
  modo: FormControl<'REGISTRADO' | 'OCASIONAL'>;
  vehiculoId: FormControl<string>;
  placa: FormControl<string>;
  tipoVehiculo: FormControl<string>;
  marca: FormControl<string>;
  modelo: FormControl<string>;
  guardarEnMaestro: FormControl<boolean>;
  temperatura: FormControl<number | null>;
  precinto: FormControl<string>;
  guiaTransporte: FormControl<string>;
  hora: FormControl<string>;
  vehiculoConductorOk: FormControl<boolean>;
}>;

type TemperaturaForm = FormGroup<{
  id: FormControl<string | null>;
  detalleRecepcionId: FormControl<string>;
  productoId: FormControl<string>;
  temperatura: FormControl<number | null>;
  observaciones: FormControl<string>;
}>;

@Component({
  selector: 'app-recepcion-detalle',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    AppHeader,
    AppFooter,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
  ],
  templateUrl: './recepcion-detalle.html',
  styleUrl: './recepcion-detalle.scss',
})
export class RecepcionDetalle implements OnInit {
  readonly tonoEstado = tonoEstado;
  readonly textoEstado = textoEstado;
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(RecepcionService);
  private readonly bodegaService = inject(BodegaService);
  private readonly categoriaService = inject(CategoriaProductoService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly session = inject(SessionService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly buscandoPlaca = signal(false);
  private readonly placasConsultadas = new WeakMap<VehiculoForm, string>();
  readonly detalleEnEdicion = signal<number | null>(null);
  readonly recepcion = signal<Recepcion | null>(null);

  proveedores: Proveedor[] = [];
  productos: Producto[] = [];
  unidadesMedida: UnidadMedida[] = [];
  vehiculosCatalogo: Vehiculo[] = [];
  bodegas: Bodega[] = [];
  categorias: CategoriaProducto[] = [];
  observacionesAcciones: Record<string, string> = {};

  readonly controlesVerificacion: ReadonlyArray<{
    campo: CampoVerificacion;
    etiqueta: string;
  }> = [
    { campo: 'certificadoCalidad', etiqueta: 'Certificado de calidad' },
    { campo: 'plagas', etiqueta: 'Plagas' },
    { campo: 'rotuladoCorrecto', etiqueta: 'Rotulado correcto' },
    { campo: 'condicionesEmbalaje', etiqueta: 'Condiciones de embalaje' },
    { campo: 'aparienciaColorTextura', etiqueta: 'Apariencia, color y textura' },
    { campo: 'empaqueEmbalaje', etiqueta: 'Empaque / embalaje' },
    { campo: 'olor', etiqueta: 'Olor' },
  ];

  readonly resumenForm = this.fb.group({
    fechaRecepcion: this.fb.nonNullable.control('', [Validators.required]),
    factura: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(/^[A-Za-z0-9]{1,50}$/)]),
    proveedorId: this.fb.nonNullable.control('', [Validators.required]),
    bodegaId: this.fb.nonNullable.control(''),
    observaciones: this.fb.nonNullable.control('', [Validators.maxLength(5000)]),
  });

  readonly detalles = this.fb.array<DetalleForm>([]);
  readonly vehiculos = this.fb.array<VehiculoForm>([]);
  readonly temperaturas = this.fb.array<TemperaturaForm>([]);

  readonly verificacionForm = this.fb.nonNullable.group({
    certificadoCalidad: this.fb.nonNullable.control(true),
    plagas: this.fb.nonNullable.control(true),
    rotuladoCorrecto: this.fb.nonNullable.control(true),
    condicionesEmbalaje: this.fb.nonNullable.control(true),
    aparienciaColorTextura: this.fb.nonNullable.control(true),
    empaqueEmbalaje: this.fb.nonNullable.control(true),
    olor: this.fb.nonNullable.control(true),
  });

  readonly condicionAmbientalForm = this.fb.group({
    temperatura: this.fb.control<number | null>(null),
    desinfeccionRealizada: this.fb.nonNullable.control(false),
    productoDesinfeccion: this.fb.nonNullable.control('', [Validators.maxLength(150)]),
    concentracionDesinfeccion: this.fb.nonNullable.control('', [Validators.maxLength(50)]),
    observaciones: this.fb.nonNullable.control('', [Validators.maxLength(2000)]),
  });

  readonly resultadoForm = this.fb.nonNullable.group({
    resultado: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(30)]),
    fechaDecision: this.fb.nonNullable.control(''),
    observaciones: this.fb.nonNullable.control('', [Validators.maxLength(2000)]),
  });

  get id(): string {
    return this.route.snapshot.paramMap.get('id') ?? '';
  }

  get esTerminada(): boolean {
    return this.recepcion()?.estado === 'TERMINADA';
  }

  get esRechazada(): boolean {
    return this.recepcion()?.estado === 'RECHAZADA';
  }

  get soloLectura(): boolean {
    return (
      this.recepcion()?.estado !== 'EN_PROCESO' ||
      !this.session.hasAnyPermission(['Recepcion.Crear', 'Recepcion.Editar'])
    );
  }

  get puedeCrear(): boolean {
    return !this.soloLectura && this.session.hasPermission('Recepcion.Crear');
  }

  get puedeEditar(): boolean {
    return !this.soloLectura && this.session.hasPermission('Recepcion.Editar');
  }

  get puedeAprobarInconsistencias(): boolean {
    return (
      this.recepcion()?.estado === 'EN_PROCESO' &&
      this.session.hasPermission('Recepcion.AprobarInconsistencias')
    );
  }

  get tabInicial(): number {
    return this.route.snapshot.queryParamMap?.get('tab') === 'novedades' ? 3 : 0;
  }

  get puedeEliminar(): boolean {
    return !this.soloLectura && this.session.hasPermission('Recepcion.Eliminar');
  }

  puedeGuardarRelacionado(id: string | null): boolean {
    return id ? this.puedeEditar : this.puedeCrear;
  }

  detalleProtegido(id: string | null | undefined): boolean {
    return (
      !!id &&
      (this.recepcion()?.accionesMejora ?? []).some(
        (accion) => accion.estado === 'GESTIONADA' && accion.detalleRecepcionId === id,
      )
    );
  }

  get productosRecepcion(): Producto[] {
    const ids = new Set((this.recepcion()?.detalles ?? []).map((detalle) => detalle.productoId));
    return this.productos.filter((producto) => ids.has(producto.id));
  }

  get detallesConTemperatura(): DetalleRecepcion[] {
    return (this.recepcion()?.detalles ?? []).filter((detalle) =>
      this.requiereTemperatura(detalle.productoId),
    );
  }

  get cantidadAccionesMejora(): number {
    return this.recepcion()?.accionesMejora?.length ?? 0;
  }

  get accionesMejoraPendientes(): number {
    return (
      this.recepcion()?.accionesMejora?.filter((accion) => accion.estado === 'PENDIENTE').length ??
      0
    );
  }

  ngOnInit(): void {
    if (!this.id) {
      void this.router.navigate(['/recepcion']);
      return;
    }
    this.cargarTodo();
  }

  volver(): void {
    void this.router.navigate(['/recepcion']);
  }

  cargarTodo(): void {
    this.loading.set(true);

    forkJoin({
      recepcion: this.service.getById(this.id),
      proveedores: this.service.getProveedores(),
      productos: this.service.getProductos(),
      unidades: this.service.getUnidadesMedida(),
      vehiculos: this.service.getVehiculosCatalogo(),
      bodegas: this.bodegaService.getForReception(),
      categorias: this.categoriaService.getForReception(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ recepcion, proveedores, productos, unidades, vehiculos, bodegas, categorias }) => {
          this.proveedores = proveedores.data ?? [];
          this.productos = productos.data ?? [];
          this.unidadesMedida = unidades.data ?? [];
          this.vehiculosCatalogo = vehiculos.data ?? [];
          this.bodegas = bodegas.data ?? [];
          this.categorias = categorias.data ?? [];
          this.recepcion.set(recepcion.data);
          this.cargarFormularios(recepcion.data);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.mostrarErrorHttp(error, null, 'No fue posible cargar la recepción.');
        },
      });
  }

  private cargarFormularios(recepcion: Recepcion): void {
    this.habilitarFormularios();

    this.resumenForm.patchValue({
      fechaRecepcion: this.fechaInput(recepcion.fechaRecepcion),
      factura: recepcion.factura,
      proveedorId: recepcion.proveedorId,
      bodegaId: recepcion.bodegaId ?? '',
      observaciones: recepcion.observaciones ?? '',
    });

    this.resumenForm.controls.proveedorId.setValidators([
      Validators.required,
      this.seleccionCatalogoValidator(() => this.proveedores),
    ]);
    this.resumenForm.controls.bodegaId.setValidators([
      this.seleccionCatalogoValidator(() => this.bodegas),
    ]);
    this.resumenForm.controls.proveedorId.updateValueAndValidity({ emitEvent: false });
    this.resumenForm.controls.bodegaId.updateValueAndValidity({ emitEvent: false });

    this.verificacionForm.patchValue({
      certificadoCalidad: recepcion.verificacion?.certificadoCalidad ?? true,
      plagas: recepcion.verificacion?.plagas ?? true,
      rotuladoCorrecto: recepcion.verificacion?.rotuladoCorrecto ?? true,
      condicionesEmbalaje: recepcion.verificacion?.condicionesEmbalaje ?? true,
      aparienciaColorTextura: recepcion.verificacion?.aparienciaColorTextura ?? true,
      empaqueEmbalaje: recepcion.verificacion?.empaqueEmbalaje ?? true,
      olor: recepcion.verificacion?.olor ?? true,
    });
    this.observacionesAcciones = Object.fromEntries(
      (recepcion.accionesMejora ?? []).map((accion) => [
        accion.id,
        accion.justificacion ?? (accion.estado === 'GESTIONADA' ? accion.observacion : ''),
      ]),
    );

    this.condicionAmbientalForm.patchValue({
      temperatura: this.numeroNullable(recepcion.condicionAmbiental?.temperatura),
      desinfeccionRealizada: recepcion.condicionAmbiental?.desinfeccionRealizada ?? false,
      productoDesinfeccion: recepcion.condicionAmbiental?.productoDesinfeccion ?? '',
      concentracionDesinfeccion: recepcion.condicionAmbiental?.concentracionDesinfeccion ?? '',
      observaciones: recepcion.condicionAmbiental?.observaciones ?? '',
    });

    this.resultadoForm.patchValue({
      resultado: recepcion.resultado?.resultado ?? '',
      fechaDecision: this.fechaInput(recepcion.resultado?.fechaDecision),
      observaciones: recepcion.resultado?.observaciones ?? '',
    });

    this.detalles.clear();
    (recepcion.detalles ?? []).forEach((detalle) =>
      this.detalles.push(this.crearDetalleForm(detalle)),
    );

    this.vehiculos.clear();
    (recepcion.vehiculos ?? []).forEach((vehiculo) =>
      this.vehiculos.push(this.crearVehiculoForm(vehiculo)),
    );

    this.temperaturas.clear();
    const temperaturasAsignadas = new Set<string>();
    this.detallesConTemperatura.forEach((detalle) => {
      const temperatura = (recepcion.temperaturas ?? []).find(
        (registro) =>
          !temperaturasAsignadas.has(registro.id) &&
          (registro.detalleRecepcionId === detalle.id ||
            (!registro.detalleRecepcionId && registro.productoId === detalle.productoId)),
      );
      if (temperatura) temperaturasAsignadas.add(temperatura.id);
      this.temperaturas.push(this.crearTemperaturaForm(detalle, temperatura));
    });
    (recepcion.temperaturas ?? [])
      .filter(
        (temperatura) =>
          !temperaturasAsignadas.has(temperatura.id) && !temperatura.detalleRecepcionId,
      )
      .forEach((temperatura) =>
        this.temperaturas.push(this.crearTemperaturaForm(undefined, temperatura)),
      );

    if (this.soloLectura) {
      this.deshabilitarFormularios();
    } else {
      for (const detalle of this.detalles.controls) {
        if (this.detalleProtegido(detalle.controls.id.value)) detalle.disable({ emitEvent: false });
      }
      for (const temperatura of this.temperaturas.controls) {
        if (this.detalleProtegido(temperatura.controls.detalleRecepcionId.value))
          temperatura.disable({ emitEvent: false });
      }
      for (const accion of recepcion.accionesMejora ?? []) {
        if (accion.estado === 'GESTIONADA' && accion.origen === 'VERIFICACION') {
          this.verificacionForm.get(accion.control)?.disable({ emitEvent: false });
        }
      }
    }
  }

  private habilitarFormularios(): void {
    this.resumenForm.enable({ emitEvent: false });
    this.detalles.enable({ emitEvent: false });
    this.vehiculos.enable({ emitEvent: false });
    this.temperaturas.enable({ emitEvent: false });
    this.verificacionForm.enable({ emitEvent: false });
    this.condicionAmbientalForm.enable({ emitEvent: false });
    this.resultadoForm.enable({ emitEvent: false });
  }

  private deshabilitarFormularios(): void {
    this.resumenForm.disable({ emitEvent: false });
    this.detalles.disable({ emitEvent: false });
    this.vehiculos.disable({ emitEvent: false });
    this.temperaturas.disable({ emitEvent: false });
    this.verificacionForm.disable({ emitEvent: false });
    this.condicionAmbientalForm.disable({ emitEvent: false });
    this.resultadoForm.disable({ emitEvent: false });
  }

  private crearDetalleForm(detalle?: DetalleRecepcion): DetalleForm {
    const form = this.fb.group({
      id: this.fb.control<string | null>(detalle?.id ?? null),
      bodegaId: this.fb.nonNullable.control(
        detalle?.bodegaId ?? this.resumenForm.controls.bodegaId.value,
        [Validators.required, this.seleccionCatalogoValidator(() => this.bodegas)],
      ),
      productoId: this.fb.nonNullable.control(detalle?.productoId ?? '', [Validators.required]),
      unidadMedidaId: this.fb.nonNullable.control(detalle?.unidadMedidaId ?? '', [
        Validators.required,
      ]),
      cantidadSolicitada: this.fb.control<number | null>(
        this.numeroNullable(detalle?.cantidadSolicitada),
        [this.optionalPositiveValidator()],
      ),
      cantidadRecibida: this.fb.control<number | null>(
        this.numeroNullable(detalle?.cantidadRecibida),
        [Validators.required, this.requiredPositiveValidator()],
      ),
      costoUnitario: this.fb.control<number | null>(this.numeroNullable(detalle?.costoUnitario), [
        Validators.required,
        this.requiredPositiveValidator(),
      ]),
      fechaVencimiento: this.fb.nonNullable.control(this.fechaInput(detalle?.fechaVencimiento), [
        this.optionalDateValidator(),
      ]),
      loteProveedor: this.fb.nonNullable.control(detalle?.loteProveedor ?? '', [
        Validators.maxLength(100),
      ]),
      observaciones: this.fb.nonNullable.control(detalle?.observaciones ?? '', [
        Validators.maxLength(2000),
      ]),
    });

    form.controls.productoId.setValidators([
      Validators.required,
      this.seleccionCatalogoValidator(() => this.productos),
    ]);
    form.controls.unidadMedidaId.setValidators([
      Validators.required,
      this.seleccionCatalogoValidator(() => this.unidadesMedida),
    ]);
    form.controls.productoId.updateValueAndValidity({ emitEvent: false });
    form.controls.unidadMedidaId.updateValueAndValidity({ emitEvent: false });
    this.configurarReglasProducto(form);

    return form;
  }

  onProductoDetalleSeleccionado(index: number): void {
    const form = this.detalles.at(index);
    const producto = this.productoPorId(form.controls.productoId.value);
    if (producto) form.controls.unidadMedidaId.setValue(producto.unidadMedidaId);
    this.configurarReglasProducto(form);
  }

  private configurarReglasProducto(form: DetalleForm): void {
    const categoria = this.categoriaDelProducto(form.controls.productoId.value);
    form.controls.loteProveedor.setValidators(
      categoria?.requiereLote
        ? [Validators.required, Validators.maxLength(100)]
        : [Validators.maxLength(100)],
    );
    form.controls.fechaVencimiento.setValidators(
      categoria?.requiereFechaVencimiento
        ? [Validators.required, this.optionalDateValidator()]
        : [this.optionalDateValidator()],
    );
    form.controls.loteProveedor.updateValueAndValidity({ emitEvent: false });
    form.controls.fechaVencimiento.updateValueAndValidity({ emitEvent: false });
  }

  private categoriaDelProducto(productoId: string): CategoriaProducto | undefined {
    const productoDetalle = this.recepcion()?.detalles?.find(
      (detalle) => detalle.productoId === productoId,
    )?.producto;
    const producto = productoDetalle ?? this.productoPorId(productoId);

    return (
      producto?.categoriaProducto ??
      this.categorias.find((categoria) => categoria.id === producto?.categoriaProductoId)
    );
  }

  requiereLote(productoId: string): boolean {
    return this.categoriaDelProducto(productoId)?.requiereLote ?? false;
  }

  requiereFechaVencimiento(productoId: string): boolean {
    return this.categoriaDelProducto(productoId)?.requiereFechaVencimiento ?? false;
  }

  requiereTemperatura(productoId: string): boolean {
    return this.categoriaDelProducto(productoId)?.requiereTemperatura ?? false;
  }

  obtenerUnidadProducto(producto: Producto | undefined): string {
    const unidad =
      producto?.unidadMedida ??
      this.unidadesMedida.find((item) => item.id === producto?.unidadMedidaId);
    if (!unidad) return 'Selecciona un producto';
    return `${unidad.codigo} - ${unidad.nombre}${unidad.simbolo ? ` (${unidad.simbolo})` : ''}`;
  }

  agregarDetalle(): void {
    if (!this.puedeCrear || this.saving() || this.detalleEnEdicion() !== null) {
      return;
    }
    this.detalles.push(this.crearDetalleForm());
    this.detalleEnEdicion.set(this.detalles.length - 1);
  }

  editarDetalle(index: number): void {
    if (this.puedeEditar && !this.saving() && !this.detalles.at(index).disabled) {
      this.detalleEnEdicion.set(index);
    }
  }

  cancelarEdicionDetalle(index: number): void {
    const form = this.detalles.at(index);
    const id = form.controls.id.value;
    if (!id) {
      this.detalles.removeAt(index);
    } else {
      const registro = this.recepcion()?.detalles?.find((detalle) => detalle.id === id);
      if (registro) this.detalles.setControl(index, this.crearDetalleForm(registro));
    }
    this.detalleEnEdicion.set(null);
  }

  guardarDetalle(index: number): void {
    const form = this.detalles.at(index);
    if (form.disabled) return;
    if (!this.puedeGuardarRelacionado(form.controls.id.value) || this.saving()) {
      return;
    }

    this.limpiarErroresServidor(form);
    form.markAllAsTouched();
    if (form.invalid) {
      return;
    }

    const value = form.getRawValue();
    const payload: DetalleRecepcionPayload = {
      bodegaId: value.bodegaId,
      productoId: value.productoId,
      unidadMedidaId: value.unidadMedidaId,
      cantidadSolicitada:
        value.cantidadSolicitada === null ? null : Number(value.cantidadSolicitada),
      cantidadRecibida: Number(value.cantidadRecibida),
      costoUnitario: Number(value.costoUnitario),
      loteProveedor: value.loteProveedor.trim(),
      fechaVencimiento: value.fechaVencimiento || null,
      observaciones: value.observaciones.trim() || null,
    };
    this.saving.set(true);
    const request = value.id
      ? this.service.updateDetalle(this.id, value.id, payload)
      : this.service.createDetalle(this.id, payload);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        this.saving.set(false);
        this.detalleEnEdicion.set(null);
        void Swal.fire({
          title: 'Producto guardado',
          text: response.message,
          icon: 'success',
          timer: 1200,
          showConfirmButton: false,
        });
        this.recargarRecepcion();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.mostrarErrorHttp(error, form, 'No fue posible guardar el producto.');
      },
    });
  }

  eliminarDetalle(index: number): void {
    if (this.detalles.at(index).disabled) return;
    if (!this.puedeEliminar || this.saving() || this.detalles.length <= 1) {
      return;
    }
    const form = this.detalles.at(index);
    const id = form.controls.id.value;
    if (!id) {
      this.detalles.removeAt(index);
      return;
    }

    void Swal.fire({
      title: '¿Eliminar producto?',
      text: 'El producto será retirado de esta recepción.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.saving.set(true);
      this.service
        .deleteDetalle(this.id, id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.saving.set(false);
            this.recargarRecepcion();
          },
          error: (error: HttpErrorResponse) => {
            this.saving.set(false);
            this.mostrarErrorHttp(error, null, 'No fue posible eliminar el producto.');
          },
        });
    });
  }

  guardarResumen(): void {
    if (!this.puedeEditar || this.saving()) return;
    this.limpiarErroresServidor(this.resumenForm);
    this.resumenForm.markAllAsTouched();
    if (this.resumenForm.invalid) return;

    const value = this.resumenForm.getRawValue();
    const payload: ActualizarRecepcionPayload = {
      fechaRecepcion: value.fechaRecepcion,
      factura: value.factura,
      proveedorId: value.proveedorId,
      bodegaId: value.bodegaId || null,
      observaciones: value.observaciones.trim() || null,
    };
    this.ejecutarGuardado(
      this.service.update(this.id, payload),
      this.resumenForm,
      'Recepción actualizada',
      'No fue posible actualizar la recepción.',
    );
  }

  async asignarBodegaATodos(): Promise<void> {
    const bodegaId = this.resumenForm.controls.bodegaId.value;
    if (!bodegaId || !this.puedeEditar || this.saving()) return;
    const confirmacion = await Swal.fire({
      title: 'Asignar bodega a todos',
      text: 'Se actualizará la bodega de todos los productos guardados de esta recepción.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Asignar',
      cancelButtonText: 'Cancelar',
    });
    if (!confirmacion.isConfirmed) return;
    this.ejecutarGuardado(
      this.service.asignarBodega(this.id, bodegaId),
      this.resumenForm,
      'Bodega asignada',
      'No fue posible asignar la bodega.',
    );
  }

  guardarVerificacion(): void {
    const existente = !!this.recepcion()?.verificacion?.id;
    if (
      !this.puedeGuardarRelacionado(
        existente ? (this.recepcion()?.verificacion?.id ?? null) : null,
      ) ||
      this.saving()
    )
      return;
    this.verificacionForm.markAllAsTouched();
    if (this.verificacionForm.invalid) return;

    const value = this.verificacionForm.getRawValue();
    const payload: VerificacionRecepcionPayload = {
      certificadoCalidad: value.certificadoCalidad,
      plagas: value.plagas,
      rotuladoCorrecto: value.rotuladoCorrecto,
      condicionesEmbalaje: value.condicionesEmbalaje,
      aparienciaColorTextura: value.aparienciaColorTextura,
      empaqueEmbalaje: value.empaqueEmbalaje,
      olor: value.olor,
      novedades: this.controlesVerificacion
        .filter(({ campo }) => !value[campo])
        .map(({ campo }) => ({
          control: campo,
          observacion: '',
        })),
    };

    const request = this.recepcion()?.verificacion?.id
      ? this.service.updateVerificacion(this.id, payload)
      : this.service.createVerificacion(this.id, payload);
    this.ejecutarGuardado(
      request,
      this.verificacionForm,
      'Verificación guardada',
      'No fue posible guardar la verificación.',
    );
  }

  controlVerificacion(campo: CampoVerificacion): FormControl<boolean> {
    return this.verificacionForm.controls[campo];
  }

  etiquetaControl(campo: string): string {
    return this.controlesVerificacion.find((control) => control.campo === campo)?.etiqueta ?? campo;
  }

  etiquetaAccion(accion: AccionMejoraRecepcion): string {
    return accion.origen === 'TEMPERATURA'
      ? 'Temperatura fuera de rango'
      : this.etiquetaControl(accion.control);
  }

  origenAccion(accion: AccionMejoraRecepcion): string {
    return accion.origen === 'TEMPERATURA' ? 'Control de temperatura' : 'Verificación general';
  }

  afectacionAccion(accion: AccionMejoraRecepcion): string {
    const producto = accion.detalleRecepcion?.producto;
    return accion.afectacion === 'PRODUCTO' && producto
      ? `${producto.codigo} - ${producto.nombre}`
      : 'Recepción completa';
  }

  observacionAccion(accion: AccionMejoraRecepcion): string {
    return this.observacionesAcciones[accion.id] ?? accion.justificacion ?? '';
  }

  ayudaJustificacionAccion(accion: AccionMejoraRecepcion): string {
    return accion.origen === 'TEMPERATURA'
      ? 'Indica por qué decides recibir o rechazar y qué acción aplicaste; por ejemplo, choque térmico en congelador.'
      : 'Indica por qué decides recibir o rechazar y qué acción aplicaste para controlar o minimizar la novedad.';
  }

  actualizarObservacionAccion(id: string, observacion: string): void {
    this.observacionesAcciones[id] = observacion;
  }

  guardarDecisionAccion(accion: AccionMejoraRecepcion, decision: DecisionAccionMejora): void {
    if (!this.puedeAprobarInconsistencias || accion.estado !== 'PENDIENTE' || this.saving()) return;
    const observacion = this.observacionAccion(accion).trim();
    if (!observacion) {
      void Swal.fire({
        title: 'Justificación requerida',
        text: this.ayudaJustificacionAccion(accion),
        icon: 'warning',
      });
      return;
    }
    this.ejecutarGuardado(
      this.service.updateAccionMejora(this.id, accion.id, {
        decision,
        observacion,
      }),
      this.verificacionForm,
      'Novedad gestionada',
      'No fue posible gestionar la novedad.',
    );
  }

  guardarCondicionAmbiental(): void {
    if (
      !this.puedeGuardarRelacionado(this.recepcion()?.condicionAmbiental?.id ?? null) ||
      this.saving()
    )
      return;
    const value = this.condicionAmbientalForm.getRawValue();
    const payload: CondicionAmbientalPayload = {
      temperatura: value.temperatura === null ? null : Number(value.temperatura),
      desinfeccionRealizada: value.desinfeccionRealizada,
      productoDesinfeccion: value.productoDesinfeccion.trim() || null,
      concentracionDesinfeccion: value.concentracionDesinfeccion.trim() || null,
      observaciones: value.observaciones.trim() || null,
    };
    const request = this.recepcion()?.condicionAmbiental?.id
      ? this.service.updateCondicionAmbiental(this.id, payload)
      : this.service.createCondicionAmbiental(this.id, payload);
    this.ejecutarGuardado(
      request,
      this.condicionAmbientalForm,
      'Condición de cava guardada',
      'No fue posible guardar la condición de cava.',
    );
  }

  private crearVehiculoForm(registro?: RecepcionVehiculo): VehiculoForm {
    const modo = registro?.vehiculoId ? 'REGISTRADO' : 'OCASIONAL';
    const form = this.fb.group({
      id: this.fb.control<string | null>(registro?.id ?? null),
      modo: this.fb.nonNullable.control<'REGISTRADO' | 'OCASIONAL'>(modo),
      vehiculoId: this.fb.nonNullable.control(registro?.vehiculoId ?? ''),
      placa: this.fb.nonNullable.control(registro?.placaSnapshot ?? '', [Validators.maxLength(20)]),
      tipoVehiculo: this.fb.nonNullable.control(registro?.tipoVehiculoSnapshot ?? '', [
        Validators.maxLength(50),
      ]),
      marca: this.fb.nonNullable.control(registro?.marcaSnapshot ?? '', [Validators.maxLength(80)]),
      modelo: this.fb.nonNullable.control(registro?.modeloSnapshot ?? '', [
        Validators.maxLength(80),
      ]),
      guardarEnMaestro: this.fb.nonNullable.control(false),
      temperatura: this.fb.control<number | null>(this.numeroNullable(registro?.temperatura)),
      precinto: this.fb.nonNullable.control(registro?.precinto ?? '', [Validators.maxLength(100)]),
      guiaTransporte: this.fb.nonNullable.control(registro?.guiaTransporte ?? '', [
        Validators.maxLength(100),
      ]),
      hora: this.fb.nonNullable.control(
        registro ? this.horaInput(registro.hora) : this.horaActualInput(),
      ),
      vehiculoConductorOk: this.fb.nonNullable.control(registro?.vehiculoConductorOk ?? false),
    });
    this.configurarModoVehiculo(form, modo, false);
    if (registro) this.placasConsultadas.set(form, form.controls.placa.value.trim().toUpperCase());
    return form;
  }

  vehiculosDisponibles(form: VehiculoForm): Vehiculo[] {
    const seleccionado = form.controls.vehiculoId.value;
    const usados = new Set(
      this.vehiculos.controls
        .filter((actual) => actual !== form)
        .map((actual) => actual.controls.vehiculoId.value)
        .filter(Boolean),
    );
    return this.vehiculosCatalogo.filter(
      (vehiculo) => (vehiculo.id === seleccionado || vehiculo.estado) && !usados.has(vehiculo.id),
    );
  }

  cambiarModoVehiculo(form: VehiculoForm, modo: 'REGISTRADO' | 'OCASIONAL'): void {
    this.configurarModoVehiculo(form, modo, true);
  }

  placaModificada(form: VehiculoForm): void {
    this.placasConsultadas.delete(form);
    this.configurarModoVehiculo(form, 'OCASIONAL', false);
    form.patchValue({
      vehiculoId: '',
      tipoVehiculo: '',
      marca: '',
      modelo: '',
      guardarEnMaestro: false,
    });
  }

  async buscarVehiculo(form: VehiculoForm): Promise<boolean> {
    const placa = form.controls.placa.value.trim().toUpperCase();
    form.controls.placa.markAsTouched();
    if (!placa || this.saving() || this.buscandoPlaca() || form.disabled) return false;
    form.controls.placa.setValue(placa);
    if (this.placasConsultadas.get(form) === placa) return true;
    const existente = this.vehiculosCatalogo.find((v) => v.placa.trim().toUpperCase() === placa);
    const duplicado = this.vehiculos.controls.some(
      (v) => v !== form && v.controls.placa.value.trim().toUpperCase() === placa,
    );
    if (duplicado || (existente && !existente.estado)) {
      await Swal.fire({
        icon: 'warning',
        title: duplicado ? 'Vehículo ya agregado' : 'Vehículo inactivo',
        text: duplicado
          ? 'Esta placa ya está en la recepción.'
          : 'Activa el vehículo en el maestro para utilizarlo.',
      });
      return false;
    }
    if (existente) {
      this.configurarModoVehiculo(form, 'REGISTRADO', false);
      form.patchValue({
        vehiculoId: existente.id,
        placa: existente.placa,
        tipoVehiculo: existente.tipoVehiculo ?? '',
        marca: existente.marca ?? '',
        modelo: existente.modelo ?? '',
        guardarEnMaestro: false,
      });
    } else {
      this.buscandoPlaca.set(true);
      const decision = await Swal.fire({
        title: 'Placa sin registrar',
        text: `¿Deseas guardar el vehículo ${placa} para futuras recepciones o utilizarlo como ocasional?`,
        icon: 'question',
        showDenyButton: true,
        showCancelButton: true,
        confirmButtonText: 'Guardar vehículo',
        denyButtonText: 'Usar como ocasional',
        cancelButtonText: 'Cancelar',
      });
      this.buscandoPlaca.set(false);
      if (!decision.isConfirmed && !decision.isDenied) return false;
      this.configurarModoVehiculo(form, 'OCASIONAL', false);
      form.patchValue({ vehiculoId: '', guardarEnMaestro: decision.isConfirmed });
    }
    this.placasConsultadas.set(form, placa);
    return true;
  }

  adjuntarDocumento(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo || !this.puedeCrear || this.saving()) return;
    this.saving.set(true);
    this.service
      .adjuntarDocumento(this.id, archivo)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.recepcion.update((r) =>
            r ? { ...r, documentos: [...(r.documentos ?? []), data] } : r,
          );
          this.saving.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);
          this.mostrarErrorHttp(error, null, 'No fue posible adjuntar el archivo.');
        },
      });
  }

  descargarDocumento(documento: DocumentoRecepcion): void {
    this.service
      .descargarDocumento(this.id, documento.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          const enlace = document.createElement('a');
          enlace.href = url;
          enlace.download = documento.nombreArchivo;
          enlace.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        },
        error: (error: HttpErrorResponse) =>
          this.mostrarErrorHttp(error, null, 'No fue posible descargar el archivo.'),
      });
  }

  private configurarModoVehiculo(
    form: VehiculoForm,
    modo: 'REGISTRADO' | 'OCASIONAL',
    limpiar: boolean,
  ): void {
    form.controls.modo.setValue(modo, { emitEvent: false });
    if (limpiar) {
      form.controls.vehiculoId.setValue('');
      form.controls.placa.setValue('');
      form.controls.tipoVehiculo.setValue('');
      form.controls.marca.setValue('');
      form.controls.modelo.setValue('');
      form.controls.guardarEnMaestro.setValue(false);
    }
    form.controls.vehiculoId.setValidators(
      modo === 'REGISTRADO'
        ? [
            Validators.required,
            this.seleccionCatalogoValidator(() => this.vehiculosDisponibles(form)),
          ]
        : [],
    );
    form.controls.placa.setValidators(
      modo === 'OCASIONAL'
        ? [Validators.required, Validators.maxLength(20)]
        : [Validators.maxLength(20)],
    );
    form.controls.vehiculoId.updateValueAndValidity({ emitEvent: false });
    form.controls.placa.updateValueAndValidity({ emitEvent: false });
  }

  get hayVehiculoNuevoPendiente(): boolean {
    return this.vehiculos.controls.some((form) => !form.controls.id.value);
  }

  agregarVehiculo(): void {
    if (!this.puedeCrear || this.saving() || this.hayVehiculoNuevoPendiente) return;
    this.vehiculos.push(this.crearVehiculoForm());
  }

  async guardarVehiculo(index: number): Promise<void> {
    const form = this.vehiculos.at(index);
    if (!this.puedeGuardarRelacionado(form.controls.id.value) || this.saving()) return;
    if (!(await this.buscarVehiculo(form))) return;
    this.limpiarErroresServidor(form);
    form.markAllAsTouched();
    const value = form.getRawValue();
    if (value.modo === 'OCASIONAL' && value.guardarEnMaestro && !value.tipoVehiculo.trim()) {
      form.controls.tipoVehiculo.setErrors({ required: true });
    }
    if (form.invalid) return;
    const payload: RecepcionVehiculoPayload = {
      ...(value.modo === 'REGISTRADO'
        ? { vehiculoId: value.vehiculoId }
        : {
            vehiculoId: null,
            placa: value.placa.trim().toUpperCase(),
            tipoVehiculo: value.tipoVehiculo.trim() || null,
            marca: value.marca.trim() || null,
            modelo: value.modelo.trim() || null,
            guardarEnMaestro: value.guardarEnMaestro,
          }),
      temperatura: value.temperatura === null ? null : Number(value.temperatura),
      precinto: value.precinto.trim() || null,
      guiaTransporte: value.guiaTransporte.trim() || null,
      hora: value.hora || null,
      vehiculoConductorOk: value.vehiculoConductorOk,
    };
    const request = (
      value.id
        ? this.service.updateVehiculo(this.id, value.id, payload)
        : this.service.createVehiculo(this.id, payload)
    ).pipe(
      tap(({ data }) => {
        // El vehículo recién creado debe poder buscarse de nuevo sin recargar la página.
        if (
          data.vehiculoId &&
          data.vehiculo &&
          !this.vehiculosCatalogo.some((v) => v.id === data.vehiculoId)
        ) {
          this.vehiculosCatalogo = [
            ...this.vehiculosCatalogo,
            {
              id: data.vehiculoId,
              codigo: data.vehiculo.codigo ?? '',
              placa: data.placaSnapshot,
              tipoVehiculo: data.tipoVehiculoSnapshot ?? '',
              marca: data.marcaSnapshot,
              modelo: data.modeloSnapshot,
              proveedorId: this.recepcion()?.proveedorId ?? '',
              estado: true,
            },
          ];
        }
      }),
    );
    this.ejecutarGuardado(
      request,
      form,
      'Vehículo guardado',
      'No fue posible guardar el vehículo.',
    );
  }

  quitarVehiculo(index: number): void {
    const form = this.vehiculos.at(index);
    const id = form.controls.id.value;
    if (!id) {
      if (this.puedeCrear && !this.saving()) this.vehiculos.removeAt(index);
      return;
    }
    if (!this.puedeEditar || this.saving()) return;

    void Swal.fire({
      title: '¿Quitar vehículo?',
      text: 'Solo se retirará de esta recepción. El vehículo continuará disponible en el maestro.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, quitar',
      cancelButtonText: 'Cancelar',
    }).then((resultado) => {
      if (!resultado.isConfirmed) return;
      this.saving.set(true);
      this.service
        .deleteVehiculo(this.id, id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.saving.set(false);
            this.recargarRecepcion();
          },
          error: (error: HttpErrorResponse) => {
            this.saving.set(false);
            this.mostrarErrorHttp(error, null, 'No fue posible quitar el vehículo.');
          },
        });
    });
  }

  private crearTemperaturaForm(
    detalle?: DetalleRecepcion,
    registro?: TemperaturaRecepcion,
  ): TemperaturaForm {
    const temperatura = this.numeroNullable(registro?.temperatura);
    const form = this.fb.group({
      id: this.fb.control<string | null>(registro?.id ?? null),
      detalleRecepcionId: this.fb.nonNullable.control(
        registro?.detalleRecepcionId ?? detalle?.id ?? '',
        [Validators.required],
      ),
      productoId: this.fb.nonNullable.control(registro?.productoId ?? detalle?.productoId ?? '', [
        Validators.required,
      ]),
      temperatura: this.fb.control<number | null>(temperatura, [Validators.required]),
      observaciones: this.fb.nonNullable.control(registro?.observaciones ?? '', [
        Validators.maxLength(2000),
      ]),
    });
    return form;
  }

  condicionTermicaProducto(productoId: string): CondicionTermicaConfigurada | null {
    return this.productoRecepcionPorId(productoId)?.condicionTermica ?? null;
  }

  rangoEsperado(productoId: string): string {
    const condicion = this.condicionTermicaProducto(productoId);
    if (!condicion) return 'Pendiente de configurar';
    const minima = this.numeroNullable(condicion.temperaturaMinima);
    const maxima = this.numeroNullable(condicion.temperaturaMaxima);
    if (condicion.codigo === 'CONGELADO' && maxima !== null) return `< ${maxima} °C`;
    if (minima !== null && maxima !== null) return `${minima} a ${maxima} °C`;
    if (minima !== null) return `≥ ${minima} °C`;
    if (maxima !== null) return `≤ ${maxima} °C`;
    return 'Sin límites configurados';
  }

  temperaturaCumple(productoId: string, temperatura: number | null): boolean | null {
    const condicion = this.condicionTermicaProducto(productoId);
    const valor = this.numeroNullable(temperatura);
    if (!condicion || valor === null) return null;
    const minima = this.numeroNullable(condicion.temperaturaMinima);
    const maxima = this.numeroNullable(condicion.temperaturaMaxima);
    if (condicion.codigo === 'CONGELADO') return maxima !== null && valor < maxima;
    return (minima === null || valor >= minima) && (maxima === null || valor <= maxima);
  }

  guardarTemperatura(index: number): void {
    const form = this.temperaturas.at(index);
    if (form.disabled) return;
    if (!this.puedeGuardarRelacionado(form.controls.id.value) || this.saving()) return;
    this.limpiarErroresServidor(form);
    form.markAllAsTouched();
    if (form.invalid) return;
    const value = form.getRawValue();
    const payload: TemperaturaRecepcionPayload = {
      detalleRecepcionId: value.detalleRecepcionId || null,
      temperatura: Number(value.temperatura),
      observaciones: value.observaciones.trim() || null,
    };
    const request = value.id
      ? this.service.updateTemperatura(this.id, value.id, payload)
      : this.service.createTemperatura(this.id, payload);
    this.ejecutarGuardado(
      request,
      form,
      'Temperatura guardada',
      'No fue posible guardar la temperatura.',
    );
  }

  eliminarTemperatura(index: number): void {
    if (this.temperaturas.at(index).disabled) return;
    if (!this.puedeEliminar || this.saving()) return;
    const form = this.temperaturas.at(index);
    const id = form.controls.id.value;
    if (!id) {
      this.temperaturas.removeAt(index);
      return;
    }
    this.saving.set(true);
    this.service
      .deleteTemperatura(this.id, id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.recargarRecepcion();
        },
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);
          this.mostrarErrorHttp(error, null, 'No fue posible eliminar la temperatura.');
        },
      });
  }

  guardarResultado(): void {
    if (!this.puedeGuardarRelacionado(this.recepcion()?.resultado?.id ?? null) || this.saving())
      return;
    this.resultadoForm.markAllAsTouched();
    if (this.resultadoForm.invalid) return;
    const value = this.resultadoForm.getRawValue();
    const payload: ResultadoRecepcionPayload = {
      resultado: value.resultado.trim(),
      fechaDecision: value.fechaDecision || null,
      observaciones: value.observaciones.trim() || null,
    };
    const request = this.recepcion()?.resultado?.id
      ? this.service.updateResultado(this.id, payload)
      : this.service.createResultado(this.id, payload);
    this.ejecutarGuardado(
      request,
      this.resultadoForm,
      'Resultado guardado',
      'No fue posible guardar el resultado.',
    );
  }

  finalizar(): void {
    if (!this.puedeEditar || this.saving()) return;
    void Swal.fire({
      title: '¿Terminar recepción?',
      text: 'Después de terminarla quedará en modo de solo lectura.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Terminar proceso',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.saving.set(true);
      this.service
        .finalizar(this.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (response) => {
            this.saving.set(false);
            const rechazada = response.data.estado === 'RECHAZADA';
            void Swal.fire({
              title: rechazada ? 'Recepción rechazada' : 'Recepción terminada',
              text: response.message,
              icon: rechazada ? 'warning' : 'success',
              timer: 1400,
              showConfirmButton: false,
            });
            this.recargarRecepcion();
          },
          error: (error: HttpErrorResponse) => {
            this.saving.set(false);
            this.mostrarErrorHttp(error, null, 'No fue posible terminar la recepción.');
          },
        });
    });
  }

  private ejecutarGuardado<T>(
    request: import('rxjs').Observable<{ success: boolean; message: string; data: T }>,
    control: AbstractControl,
    titulo: string,
    fallback: string,
  ): void {
    this.saving.set(true);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        this.saving.set(false);
        void Swal.fire({
          title: titulo,
          text: response.message,
          icon: 'success',
          timer: 1200,
          showConfirmButton: false,
        });
        this.recargarRecepcion();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.mostrarErrorHttp(error, control, fallback);
      },
    });
  }

  private recargarRecepcion(): void {
    this.service
      .getById(this.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.recepcion.set(response.data);
          this.cargarFormularios(response.data);
        },
        error: (error: HttpErrorResponse) =>
          this.mostrarErrorHttp(error, null, 'No fue posible recargar la recepción.'),
      });
  }

  private mostrarErrorHttp(
    error: HttpErrorResponse,
    root: AbstractControl | null,
    fallback: string,
  ): void {
    const body = error.error as ApiErrorResponse | null;
    if (error.status === 422 && root && Array.isArray(body?.errors) && body.errors.length) {
      body.errors.forEach((item) => {
        if (!item.path) return;
        const normalized = item.path.replace(/\[(\d+)\]/g, '.$1');
        const control = root.get(normalized);
        if (control) {
          control.setErrors({ ...control.errors, server: item.msg });
          control.markAsTouched();
        }
      });
    }

    const byStatus: Record<number, string> = {
      400: 'La solicitud contiene datos incorrectos.',
      401: 'La sesión expiró o no es válida. Inicia sesión nuevamente.',
      403: 'No tienes permisos para realizar esta acción.',
      404: 'El registro no existe o fue eliminado.',
      409: 'La operación entra en conflicto con el estado actual de la recepción.',
      422: 'Revisa la información registrada.',
      500: 'Ocurrió un error interno en el servidor.',
    };
    const detalleErrores = this.formatearErroresApi(body?.errors);
    const message = [body?.message ?? byStatus[error.status] ?? fallback, detalleErrores]
      .filter(Boolean)
      .join('\n');
    void Swal.fire({
      title: error.status === 422 ? 'Validación' : 'Error',
      text: message,
      icon: error.status === 422 ? 'warning' : 'error',
    });
  }

  private formatearErroresApi(errors: ApiErrorResponse['errors']): string {
    if (Array.isArray(errors))
      return errors
        .map((item) => item.msg)
        .filter(Boolean)
        .join('\n');
    if (!errors) return '';
    return Object.entries(errors)
      .map(
        ([field, value]) =>
          `${field}: ${typeof value === 'string' ? value : JSON.stringify(value)}`,
      )
      .join('\n');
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
    if (!(control.touched || control.dirty) || !control.errors) return null;
    if (typeof control.errors['server'] === 'string') return control.errors['server'] as string;
    if (control.errors['required']) return 'Este campo es obligatorio.';
    if (control.errors['catalogSelection']) return 'Selecciona un registro válido del catálogo.';
    if (control.errors['min'] || control.errors['positive'])
      return 'El valor debe ser mayor que cero.';
    if (control.errors['maxlength']) return 'El texto supera la longitud permitida.';
    if (control.errors['date']) return 'Ingresa una fecha válida.';
    return 'Valor inválido.';
  }

  obtenerEstadoTexto(): string {
    const estado = this.recepcion()?.estado;
    if (estado === 'TERMINADA') return 'Terminada';
    if (estado === 'RECHAZADA') return 'Rechazada';
    if (estado === 'EN_PROCESO') return 'En proceso';
    return estado ?? '—';
  }

  productoPorId(id: string): Producto | undefined {
    return this.productos.find((producto) => producto.id === id);
  }

  productoRecepcionPorId(id: string): Producto | RecepcionProducto | undefined {
    return (
      this.recepcion()?.detalles?.find((detalle) => detalle.productoId === id)?.producto ??
      this.productoPorId(id)
    );
  }

  obtenerCategoriaProducto(producto: Producto | undefined): string {
    return (
      producto?.categoriaProducto?.nombre ??
      this.categorias.find((categoria) => categoria.id === producto?.categoriaProductoId)?.nombre ??
      'Sin categoría'
    );
  }

  obtenerClasificacionProducto(producto: Producto | undefined): string {
    const clasificacion =
      producto?.categoriaProducto?.clasificacionMp ??
      this.categorias.find((categoria) => categoria.id === producto?.categoriaProductoId)
        ?.clasificacionMp ??
      null;
    if (clasificacion === 'PERECEDERA') return 'MP Perecedera';
    if (clasificacion === 'NO_PERECEDERA') return 'MP No perecedera';
    return 'No aplica';
  }

  obtenerBodega(id: string): string {
    const bodega = this.bodegas.find((item) => item.id === id);
    return bodega ? `${bodega.codigo} - ${bodega.nombre}` : id;
  }

  obtenerUnidad(id: string): string {
    const unidad = this.unidadesMedida.find((item) => item.id === id);
    return unidad ? `${unidad.nombre}${unidad.simbolo ? ` (${unidad.simbolo})` : ''}` : id;
  }

  obtenerProducto(id: string): string {
    const producto = this.productoPorId(id);
    return producto ? `${producto.codigo} - ${producto.nombre}` : id;
  }

  obtenerTipoMovimiento(tipo: string): string {
    return tipo === 'EN' ? 'Entrada' : tipo === 'SA' ? 'Salida' : tipo;
  }

  formatearFecha(fecha?: string | null): string {
    if (!fecha) return '—';
    const date = new Date(fecha);
    return Number.isNaN(date.getTime())
      ? fecha
      : new Intl.DateTimeFormat('es-CO', {
          dateStyle: 'medium',
          timeStyle: fecha.includes('T') ? 'short' : undefined,
        }).format(date);
  }

  formatearMoneda(valor?: number | null): string {
    if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) return '—';
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 6,
    }).format(Number(valor));
  }

  private seleccionCatalogoValidator(catalogo: () => ReadonlyArray<{ id: string }>): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      return catalogo().some((item) => item.id === control.value)
        ? null
        : { catalogSelection: true };
    };
  }

  private optionalPositiveValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (control.value === null || control.value === undefined) return null;
      return Number(control.value) > 0 ? null : { positive: true };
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
      return /^\d{4}-\d{2}-\d{2}$/.test(String(control.value)) &&
        !Number.isNaN(new Date(`${control.value}T00:00:00`).getTime())
        ? null
        : { date: true };
    };
  }

  private fechaInput(fecha?: string | null): string {
    return fecha ? fecha.substring(0, 10) : '';
  }

  private horaInput(hora?: string | null): string {
    return hora ? hora.substring(0, 5) : '';
  }

  private horaActualInput(): string {
    const ahora = new Date();
    return `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
  }

  private numeroNullable(value?: number | string | null): number | null {
    return value === null || value === undefined ? null : Number(value);
  }
}
