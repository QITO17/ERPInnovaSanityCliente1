import { CommonModule } from '@angular/common';
import {
  Component,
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
import Swal from 'sweetalert2';
import { SessionService } from '../../../../core/auth/session.service';
import { LoteSolicitudMp, SolicitudMp, TipoSolicitudMp } from '../../models/solicitud-mp.model';
import { SolicitudesMpService } from '../../services/solicitudes-mp.service';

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

  readonly solicitudes = signal<SolicitudMp[]>([]);
  readonly seleccionada = signal<SolicitudMp | null>(null);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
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
  readonly lotesProducto = computed(() =>
    this.lotes().filter((lote) => lote.productoId === this.productoId()),
  );
  readonly estadoFiltro = new FormControl('PENDIENTE', { nonNullable: true });
  readonly tipoFiltro = new FormControl('', { nonNullable: true });
  readonly otFiltro = new FormControl('', { nonNullable: true });
  readonly formulario = new FormGroup({
    cantidad: new FormControl<number | null>(null, [Validators.required, Validators.min(0.000001)]),
    motivo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(2000)],
    }),
  });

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

  ngOnChanges(): void {
    this.tipoNuevo.set(null);
    this.seleccionada.set(null);
    void this.cargar();
  }

  async cargar(): Promise<void> {
    const version = ++this.versionCarga;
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
    const ordenId = this.ordenId;
    this.guardando.set(true);
    this.error.set('');
    this.tipoNuevo.set(null);
    try {
      const respuesta = await firstValueFrom(this.api.catalogos(ordenId, tipo));
      if (ordenId !== this.ordenId) return;
      this.lotes.set(respuesta.data.lotes);
      this.productoId.set('');
      this.loteElegido.set(null);
      this.formulario.reset({ cantidad: null, motivo: '' });
      this.tipoNuevo.set(tipo);
    } catch (error) {
      this.error.set(this.mensajeError(error));
    } finally {
      this.guardando.set(false);
    }
  }

  seleccionarProducto(id: string): void {
    this.productoId.set(id);
    this.loteElegido.set(null);
    this.formulario.controls.cantidad.reset();
  }

  async crear(): Promise<void> {
    const lote = this.loteElegido();
    const tipo = this.tipoNuevo();
    if (!this.puedeCrear || !this.ordenId || !lote || !tipo || this.guardando()) return;
    this.formulario.markAllAsTouched();
    const valores = this.formulario.getRawValue();
    if (this.formulario.invalid || !valores.motivo.trim() || !Number.isFinite(valores.cantidad))
      return;
    this.guardando.set(true);
    this.error.set('');
    try {
      await firstValueFrom(
        this.api.crear(this.ordenId, {
          tipo,
          productoId: lote.productoId,
          lote: lote.lote,
          fechaVencimiento: lote.fechaVencimiento,
          cantidad: valores.cantidad!,
          unidadMedidaId: lote.unidadMedidaId,
          bodegaOrigenId: lote.bodegaOrigenId,
          bodegaDestinoId: lote.bodegaDestinoId,
          motivo: valores.motivo.trim(),
        }),
      );
      this.tipoNuevo.set(null);
      await this.cargar();
      await aviso.fire({
        icon: 'success',
        title: 'Solicitud pendiente creada',
        text: 'No se movió ni reservó inventario. Se atenderá desde Órdenes de Producción.',
      });
    } catch (error) {
      this.error.set(this.mensajeError(error));
    } finally {
      this.guardando.set(false);
    }
  }

  async resolver(solicitud: SolicitudMp, accion: 'EJECUTAR' | 'RECHAZAR'): Promise<void> {
    if (!this.puedeResolver || this.guardando()) return;
    this.guardando.set(true);
    this.error.set('');
    try {
      const respuesta = await aviso.fire({
        icon: 'warning',
        title: accion === 'EJECUTAR' ? '¿Aprobar y ejecutar solicitud?' : 'Rechazar solicitud',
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
      if (!respuesta.isConfirmed) return;
      await firstValueFrom(
        this.api.resolver(solicitud.id, accion, respuesta.value?.trim() || null),
      );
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
      this.error.set(this.mensajeError(error));
      await this.cargar();
      this.error.set(this.mensajeError(error));
    } finally {
      this.guardando.set(false);
    }
  }

  private mensajeError(error: unknown): string {
    return (
      (error as { error?: { message?: string } }).error?.message ||
      'No fue posible completar la operación.'
    );
  }
}
