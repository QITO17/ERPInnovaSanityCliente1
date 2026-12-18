import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import Swal from 'sweetalert2';
import { SessionService } from '../../../../core/auth/session.service';
import { LoteSolicitudMp, SolicitudMp, TipoSolicitudMp } from '../../models/solicitud-mp.model';
import { SolicitudesMpService } from '../../services/solicitudes-mp.service';
import { SearchableSelect } from '../../../../shared/searchable-select/searchable-select';

const aviso = Swal.mixin({ customClass: { container: 'produccion-alert-container' } });

@Component({
  selector: 'app-solicitudes-mp',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    SearchableSelect,
  ],
  templateUrl: './solicitudes-mp.component.html',
  styleUrl: './solicitudes-mp.component.scss',
})
export class SolicitudesMpComponent implements OnChanges {
  @Input() modo: 'control' | 'ordenes' = 'control';
  @Input() ordenId?: string;
  @Input() estadoOrden?: string;
  @Output() pendientesChange = new EventEmitter<number>();
  @Output() actualizada = new EventEmitter<void>();
  private readonly api = inject(SolicitudesMpService);
  private readonly session = inject(SessionService);
  private versionCarga = 0;
  private versionFormulario = 0;
  private versionContexto = 0;
  private solicitudPendiente: { firma: string; idempotencia: string } | null = null;

  readonly solicitudes = signal<SolicitudMp[]>([]);
  readonly seleccionada = signal<SolicitudMp | null>(null);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly cargandoCatalogos = signal(false);
  readonly error = signal('');
  readonly tipoNuevo = signal<TipoSolicitudMp | null>(null);
  readonly lotes = signal<LoteSolicitudMp[]>([]);
  readonly productoId = signal('');
  readonly loteElegido = signal<LoteSolicitudMp | null>(null);
  readonly productos = computed(() => [
    ...new Map(
      this.lotes().map((lote) => [
        lote.productoId,
        {
          id: lote.productoId,
          nombre: lote.producto,
          codigo: lote.productoCodigo,
        },
      ]),
    ).values(),
  ]);
  readonly opcionesProductos = computed(() =>
    this.productos().map((p) => ({ id: p.id, label: `${p.codigo} · ${p.nombre}` })),
  );
  readonly lotesProducto = computed(() =>
    this.lotes().filter((lote) => lote.productoId === this.productoId()),
  );
  readonly estadoFiltro = new FormControl('PENDIENTE', { nonNullable: true });
  readonly tipoFiltro = new FormControl('', { nonNullable: true });
  readonly otFiltro = new FormControl('', { nonNullable: true });
  readonly formulario = new FormGroup({
    productoId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    loteId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    cantidad: new FormControl<number | null>(null, [Validators.required, Validators.min(0.000001)]),
    motivo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(2000), Validators.pattern(/\S/)],
    }),
  });
  constructor() {
    this.formulario.controls.productoId.valueChanges
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((id) => this.seleccionarProducto(id));
  }

  get puedeCrear(): boolean {
    return (
      this.modo === 'control' &&
      !!this.ordenId &&
      ['LISTA_PRODUCCION', 'EN_PRODUCCION'].includes(this.estadoOrden || '') &&
      this.session.hasPermission('produccion.control.editar')
    );
  }

  get puedeResolver(): boolean {
    return this.modo === 'ordenes' && this.session.hasPermission('produccion.confirmar_salida_mp');
  }

  puedeEjecutar(solicitud: SolicitudMp): boolean {
    return this.puedeResolver && ['PENDIENTE', 'APROBADA'].includes(solicitud.estado) &&
      (['LISTA_PRODUCCION', 'EN_PRODUCCION'].includes(solicitud.orden.estado) ||
        (solicitud.tipo === 'DEVOLUCION' && solicitud.orden.estado === 'FINALIZADA'));
  }

  ngOnChanges(): void {
    this.versionContexto++;
    this.cancelarSolicitud();
    this.guardando.set(false);
    this.solicitudes.set([]);
    this.seleccionada.set(null);
    void this.cargar();
  }

  async cargar(): Promise<void> {
    const version = ++this.versionCarga;
    if (this.modo === 'control' && !this.ordenId) {
      this.solicitudes.set([]);
      this.pendientesChange.emit(0);
      this.cargando.set(false);
      return;
    }
    this.cargando.set(true);
    this.error.set('');
    try {
      const respuesta = await firstValueFrom(
        this.api.listar(
          {
            estado: this.estadoFiltro.value,
            tipo: this.tipoFiltro.value,
            ot: this.otFiltro.value.trim(),
          },
          this.modo === 'control' ? this.ordenId : undefined,
        ),
      );
      if (version !== this.versionCarga) return;
      this.solicitudes.set(respuesta.data.solicitudes);
      this.pendientesChange.emit(respuesta.data.pendientes);
      const id = this.seleccionada()?.id;
      if (id) this.seleccionada.set(respuesta.data.solicitudes.find((s) => s.id === id) || null);
    } catch (error) {
      if (version === this.versionCarga) this.error.set(this.mensajeError(error));
    } finally {
      if (version === this.versionCarga) this.cargando.set(false);
    }
  }

  async abrirSolicitud(tipo: TipoSolicitudMp): Promise<void> {
    if (!this.puedeCrear || !this.ordenId || this.guardando()) return;
    this.cancelarSolicitud();
    this.tipoNuevo.set(tipo);
    await this.actualizarLotes();
  }

  cancelarSolicitud(): void {
    this.versionFormulario++;
    this.tipoNuevo.set(null);
    this.lotes.set([]);
    this.loteElegido.set(null);
    this.cargandoCatalogos.set(false);
    this.solicitudPendiente = null;
    this.formulario.enable({ emitEvent: false });
    this.formulario.reset({ productoId: '', loteId: '', cantidad: null, motivo: '' });
  }

  async actualizarLotes(): Promise<void> {
    const tipo = this.tipoNuevo();
    if (!tipo || !this.puedeCrear || !this.ordenId || this.guardando()) return;
    const version = ++this.versionFormulario;
    const ordenId = this.ordenId;
    const anterior = this.formulario.getRawValue();
    this.cargandoCatalogos.set(true);
    this.error.set('');
    try {
      const respuesta = await firstValueFrom(this.api.catalogos(ordenId, tipo));
      if (version !== this.versionFormulario || ordenId !== this.ordenId) return;
      this.lotes.set(respuesta.data.lotes);
      const producto =
        this.productos().find((p) => p.id === anterior.productoId) ??
        (this.productos().length === 1 ? this.productos()[0] : null);
      this.formulario.controls.productoId.setValue(producto?.id ?? '');
      if (anterior.loteId) {
        this.seleccionarLote(anterior.loteId);
        this.formulario.controls.cantidad.setValue(anterior.cantidad);
        if (!this.loteElegido())
          this.error.set(
            'El lote seleccionado ya no está disponible. Selecciona otro lote o bodega.',
          );
      }
    } catch (error) {
      if (version === this.versionFormulario) {
        this.lotes.set([]);
        this.loteElegido.set(null);
        this.formulario.controls.loteId.setValue('');
        this.error.set(this.mensajeError(error));
      }
    } finally {
      if (version === this.versionFormulario) this.cargandoCatalogos.set(false);
    }
  }

  async actualizar(): Promise<void> {
    if (this.guardando()) return;
    await this.cargar();
    if (this.tipoNuevo()) await this.actualizarLotes();
    this.actualizada.emit();
  }

  claveLote(lote: LoteSolicitudMp): string {
    return JSON.stringify([
      lote.productoId,
      lote.unidadMedidaId,
      lote.lote,
      lote.fechaVencimiento,
      lote.bodegaOrigenId,
      lote.bodegaDestinoId,
    ]);
  }

  seleccionarProducto(id: string): void {
    this.productoId.set(id);
    this.loteElegido.set(null);
    this.formulario.controls.loteId.setValue('');
    this.formulario.controls.cantidad.reset();
    if (this.lotesProducto().length === 1)
      this.seleccionarLote(this.claveLote(this.lotesProducto()[0]));
  }

  seleccionarLote(clave: string): void {
    const lote = this.lotesProducto().find((l) => this.claveLote(l) === clave) ?? null;
    this.loteElegido.set(lote);
    this.formulario.controls.loteId.setValue(lote ? clave : '');
    const cantidad = this.formulario.controls.cantidad;
    cantidad.setValidators([
      Validators.required,
      Validators.min(0.000001),
      Validators.pattern(/^\d{1,12}(\.\d{1,6})?$/),
      ...(lote ? [Validators.max(lote.disponible)] : []),
    ]);
    cantidad.reset();
  }

  async crear(): Promise<void> {
    const lote = this.loteElegido();
    const tipo = this.tipoNuevo();
    if (
      !this.puedeCrear ||
      !this.ordenId ||
      !lote ||
      !tipo ||
      this.guardando() ||
      this.cargandoCatalogos()
    )
      return;
    this.formulario.markAllAsTouched();
    const valores = this.formulario.getRawValue();
    if (this.formulario.invalid || !valores.motivo.trim() || !Number.isFinite(valores.cantidad))
      return;
    if (
      lote.productoId !== this.formulario.controls.productoId.value ||
      this.claveLote(lote) !== this.formulario.controls.loteId.value
    )
      return;
    const ordenId = this.ordenId;
    const version = this.versionFormulario;
    const contexto = this.versionContexto;
    const datos = {
      tipo,
      productoId: lote.productoId,
      lote: lote.lote,
      fechaVencimiento: lote.fechaVencimiento,
      cantidad: valores.cantidad!,
      unidadMedidaId: lote.unidadMedidaId,
      bodegaOrigenId: lote.bodegaOrigenId,
      bodegaDestinoId: lote.bodegaDestinoId,
      motivo: valores.motivo.trim(),
    };
    const firma = JSON.stringify({ ordenId, ...datos });
    if (this.solicitudPendiente?.firma !== firma)
      this.solicitudPendiente = { firma, idempotencia: crypto.randomUUID() };
    this.guardando.set(true);
    this.formulario.disable({ emitEvent: false });
    this.error.set('');
    try {
      const respuesta = await firstValueFrom(
        this.api.crear(ordenId, { ...datos, idempotencia: this.solicitudPendiente.idempotencia }),
      );
      if (version !== this.versionFormulario || ordenId !== this.ordenId) return;
      this.cancelarSolicitud();
      await this.cargar();
      this.actualizada.emit();
      await aviso.fire({
        icon: 'success',
        title:
          respuesta.data.estado === 'ATENDIDA'
            ? 'Solicitud ya atendida'
            : respuesta.data.estado === 'RECHAZADA'
              ? 'Solicitud ya rechazada'
              : 'Solicitud pendiente registrada',
        text:
          respuesta.data.estado === 'ATENDIDA'
            ? 'La solicitud ya estaba registrada y sus movimientos de inventario ya fueron ejecutados.'
            : respuesta.data.estado === 'RECHAZADA'
              ? 'Se recuperó la solicitud registrada; no se generaron movimientos nuevos.'
              : 'No se movió ni reservó inventario. Se atenderá desde Órdenes de Producción.',
      });
    } catch (error) {
      if (version === this.versionFormulario && ordenId === this.ordenId) {
        if ((error as { status?: number }).status === 409) {
          this.guardando.set(false);
          this.formulario.enable({ emitEvent: false });
          await this.actualizarLotes();
        }
        if (contexto === this.versionContexto) this.error.set(this.mensajeError(error));
      }
    } finally {
      if (contexto === this.versionContexto && ordenId === this.ordenId) {
        this.guardando.set(false);
        this.formulario.enable({ emitEvent: false });
      }
    }
  }

  async resolver(solicitud: SolicitudMp, accion: 'EJECUTAR' | 'RECHAZAR'): Promise<void> {
    if (
      !this.puedeResolver ||
      (accion === 'EJECUTAR' && !this.puedeEjecutar(solicitud)) ||
      this.guardando() ||
      !['PENDIENTE', 'APROBADA'].includes(solicitud.estado)
    )
      return;
    const contexto = this.versionContexto;
    this.guardando.set(true);
    this.error.set('');
    try {
      const respuesta = await aviso.fire({
        customClass: {
          container: 'produccion-alert-container',
          popup: 'solicitud-mp-resolver-dialog',
        },
        icon: 'warning',
        title: accion === 'EJECUTAR' ? '¿Aprobar y ejecutar el movimiento de MP?' : 'Rechazar movimiento de MP',
        text: `${solicitud.orden.numero} · ${solicitud.producto.nombre} · ${solicitud.cantidad} ${solicitud.unidadMedida.simbolo}. ${solicitud.bodegaOrigen.nombre} → ${solicitud.bodegaDestino.nombre}.`,
        input: 'textarea',
        inputLabel: accion === 'RECHAZAR' ? 'Observación obligatoria' : 'Observación (opcional)',
        inputAttributes: { maxlength: '2000' },
        inputValidator: (valor) =>
          accion === 'RECHAZAR' && !valor.trim() ? 'Escribe el motivo del rechazo.' : undefined,
        showCancelButton: true,
        confirmButtonText: accion === 'EJECUTAR' ? 'Aprobar y ejecutar' : 'Rechazar',
        cancelButtonText: 'Volver',
        focusCancel: true,
      });
      if (!respuesta.isConfirmed || contexto !== this.versionContexto) return;
      await firstValueFrom(
        this.api.resolver(solicitud.id, accion, respuesta.value?.trim() || null),
      );
      if (contexto !== this.versionContexto) return;
      await this.cargar();
      this.actualizada.emit();
      await aviso.fire({
        icon: 'success',
        title: accion === 'EJECUTAR' ? 'Solicitud atendida' : 'Solicitud rechazada',
        text:
          accion === 'EJECUTAR'
            ? 'La salida y la entrada quedaron registradas.'
            : 'No se generaron movimientos.',
      });
    } catch (error) {
      if (contexto !== this.versionContexto) return;
      this.error.set(this.mensajeError(error));
      await this.cargar();
      this.error.set(this.mensajeError(error));
    } finally {
      if (contexto === this.versionContexto) this.guardando.set(false);
    }
  }

  private mensajeError(error: unknown): string {
    return (
      (error as { error?: { message?: string } }).error?.message ||
      'No fue posible completar la operación.'
    );
  }
}
