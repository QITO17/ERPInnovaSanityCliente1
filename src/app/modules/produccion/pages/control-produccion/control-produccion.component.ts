import { tonoEstado, textoEstado } from '../../../../shared/estado';
import { CommonModule } from '@angular/common';
import { MaestroEncabezado } from '../../../maestros/shared/maestro-encabezado';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import {
  Subject,
  Subscription,
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  takeUntil,
  timer,
  fromEvent,
  merge,
} from 'rxjs';
import Swal from 'sweetalert2';
import { SolicitudesMpComponent } from '../../components/solicitudes-mp/solicitudes-mp.component';

import { SessionService } from '../../../../core/auth/session.service';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import {
  DetalleControlProduccion,
  GuardarMermaPayload,
  MermaProduccion,
  OrdenControlResumen,
  ContextoCalidadProduccion,
  PreparacionCierreProduccion,
} from '../../models/control-produccion.model';
import { ControlProduccionService } from '../../services/control-produccion.service';

const alertasProduccion = Swal.mixin({
  customClass: { container: 'produccion-alert-container' },
});

@Component({
  selector: 'app-control-produccion',
  standalone: true,
  imports: [
    MaestroEncabezado,
    CommonModule,
    SolicitudesMpComponent,
    ReactiveFormsModule,
    AppHeader,
    AppFooter,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './control-produccion.component.html',
  styleUrl: './control-produccion.component.scss',
})
export class ControlProduccionComponent implements OnInit, OnDestroy {
  readonly tonoEstado = tonoEstado;
  readonly textoEstado = textoEstado;
  private readonly api = inject(ControlProduccionService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly destruir$ = new Subject<void>();

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly ordenes = signal<OrdenControlResumen[]>([]);
  readonly detalle = signal<DetalleControlProduccion | null>(null);
  readonly fechasInicio = signal<Record<string, string>>({});
  readonly cantidades = signal<Record<string, number | null>>({});
  readonly seccion = signal<'produccion' | 'mermas' | 'calidad' | 'solicitudes'>('produccion');
  readonly esSemielaborado = computed(() => this.detalle()?.orden.tipoOrden === 'OS');
  readonly calidad = signal<ContextoCalidadProduccion | null>(null);
  readonly errorCalidad = signal('');
  readonly cargandoCalidad = signal(false);
  readonly solicitandoCalidad = signal(false);
  private consultaCalidad?: Subscription;
  readonly formatoCalidadId = signal('');
  readonly productoCalidadId = signal('');
  readonly modalMerma = signal(false);
  readonly modalCierre = signal(false);
  readonly preparandoCierre = signal(false);
  readonly cerrandoProduccion = signal(false);
  readonly preparacionCierre = signal<PreparacionCierreProduccion | null>(null);
  readonly fechasCierre = signal<Record<string, string>>({});
  readonly bodegaCierreId = signal('');
  readonly estadoBandeja = signal<'LISTA_PRODUCCION' | 'EN_PRODUCCION' | 'FINALIZADA'>(
    'LISTA_PRODUCCION',
  );
  readonly mermaEditandoId = signal<string | null>(null);
  readonly tipoMerma = signal<'MP' | 'PT'>('MP');
  readonly productoMermaId = signal('');
  readonly cantidadMerma = signal<number | null>(null);
  readonly numero = Number;

  readonly busqueda = new FormControl('', { nonNullable: true });
  readonly formularioMerma = new FormGroup({
    tipoMerma: new FormControl<'MP' | 'PT'>('MP', { nonNullable: true }),
    productoId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    cantidad: new FormControl<number | null>(null, [Validators.required, Validators.min(0.000001)]),
    motivoMermaId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    observacion: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(2000)],
    }),
  });

  readonly indicadores = computed(() => {
    const detalle = this.detalle();
    const planeado = (detalle?.resultados || []).reduce(
      (total, item) => total + Number(item.cantidadPlaneada),
      0,
    );
    const producido = (detalle?.resultados || []).reduce(
      (total, item) => total + Number(item.cantidadProducida),
      0,
    );
    const mermaPt = (detalle?.mermas || [])
      .filter((item) => item.tipoMerma === 'PT')
      .reduce((total, item) => total + Number(item.cantidad), 0);
    return {
      planeado: this.redondear(planeado),
      producido: this.redondear(producido),
      mermaPt: this.redondear(mermaPt),
      diferencia: this.redondear(producido - planeado),
      utilPreliminar: this.redondear(producido),
      pendiente: this.redondear(planeado - producido - mermaPt),
    };
  });

  readonly resumenMermas = computed(() => {
    const mermas = this.detalle()?.mermas || [];
    return {
      mp: this.redondear(
        mermas
          .filter((item) => item.tipoMerma === 'MP')
          .reduce((total, item) => total + Number(item.cantidad), 0),
      ),
      pt: this.redondear(
        mermas
          .filter((item) => item.tipoMerma === 'PT')
          .reduce((total, item) => total + Number(item.cantidad), 0),
      ),
    };
  });

  readonly productosMerma = computed(() => {
    const detalle = this.detalle();
    if (!detalle) return [];
    if (this.tipoMerma() === 'MP') {
      return detalle.consumosMp.map((item) => ({
        id: item.productoId,
        codigo: item.producto.codigo,
        nombre: item.producto.nombre,
        limite: this.redondear(item.cantidadConsumida),
        unidad: item.unidadMedida.simbolo,
        registrado: true,
      }));
    }
    return detalle.resultados.map((item) => ({
      id: item.productoTerminadoId,
      codigo: item.productoTerminado.codigo,
      nombre: item.productoTerminado.nombre,
      limite: this.redondear(item.cantidadPlaneada),
      unidad: item.unidadMedida.simbolo,
      registrado: item.registrado,
    }));
  });

  readonly estadoMermaPt = computed(() => {
    if (this.tipoMerma() !== 'PT') return null;
    const detalle = this.detalle();
    const productoId = this.productoMermaId();
    const resultado = detalle?.resultados.find((item) => item.productoTerminadoId === productoId);
    if (!detalle || !resultado) return null;
    const mermaRegistrada = this.redondear(
      detalle.mermas
        .filter(
          (item) =>
            item.tipoMerma === 'PT' &&
            item.productoId === productoId &&
            item.id !== this.mermaEditandoId(),
        )
        .reduce((total, item) => total + Number(item.cantidad), 0),
    );
    const planeado = this.redondear(resultado.cantidadPlaneada);
    const producido = this.redondear(resultado.cantidadProducida);
    return {
      planeado,
      producido,
      mermaRegistrada,

      unidad: resultado.unidadMedida.simbolo,
    };
  });

  get puedeEditarProduccion(): boolean {
    return (
      this.detalle()?.orden.estado === 'EN_PRODUCCION' &&
      this.session.hasPermission('produccion.control.editar')
    );
  }

  get puedeRegistrarMerma(): boolean {
    return (
      this.detalle()?.orden.estado === 'EN_PRODUCCION' &&
      this.session.hasPermission('produccion.mermas.registrar')
    );
  }

  get puedeAbrirInspecciones(): boolean {
    return (
      this.session.hasPermission('calidad.ver') && this.session.hasPermission('inspecciones.ver')
    );
  }

  get puedeSolicitarInspecciones(): boolean {
    return this.detalle()?.orden.estado === 'EN_PRODUCCION';
  }

  get puedeCerrarProduccion(): boolean {
    return (
      this.detalle()?.orden.estado === 'EN_PRODUCCION' &&
      this.session.hasPermission('produccion.cerrar')
    );
  }

  get puedeCambiarBodegaDestino(): boolean {
    return this.session.hasPermission('produccion.cambiar_bodega_destino');
  }

  get produccionListaParaCerrar(): boolean {
    const resultados = this.detalle()?.resultados || [];
    return (
      resultados.length > 0 &&
      this.detalle()?.estadoCalidad?.liberada === true &&
      !this.errorCalidad() &&
      resultados.every(
        (resultado) => resultado.registrado && Number(resultado.cantidadProducida) > 0,
      )
    );
  }

  ngOnInit(): void {
    this.cargarOrdenes();
    merge(timer(30000, 30000), fromEvent(window, 'focus'))
      .pipe(takeUntil(this.destruir$))
      .subscribe(() => {
        if (document.visibilityState === 'hidden') return;
        if (this.detalle()) this.cargarCalidad();
        else this.cargarOrdenes(this.busqueda.value, true);
      });
    this.busqueda.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destruir$))
      .subscribe((valor) => this.cargarOrdenes(valor));
    this.formularioMerma.controls.tipoMerma.valueChanges
      .pipe(takeUntil(this.destruir$))
      .subscribe((tipo) => {
        this.tipoMerma.set(tipo);
        this.formularioMerma.controls.productoId.setValue('');
      });
    this.formularioMerma.controls.productoId.valueChanges
      .pipe(takeUntil(this.destruir$))
      .subscribe((productoId) => this.productoMermaId.set(productoId));
    this.formularioMerma.controls.cantidad.valueChanges
      .pipe(takeUntil(this.destruir$))
      .subscribe((cantidad) => this.cantidadMerma.set(cantidad));
  }

  ngOnDestroy(): void {
    this.destruir$.next();
    this.destruir$.complete();
  }

  cargarOrdenes(buscar = '', silencioso = false): void {
    if (!silencioso) this.cargando.set(true);
    this.api.listar(buscar, this.estadoBandeja()).subscribe({
      next: (respuesta) => {
        this.ordenes.set(respuesta.data);
        if (!silencioso) this.cargando.set(false);
      },
      error: (error) => {
        if (!silencioso) {
          this.cargando.set(false);
          this.mostrarError(error, 'No fue posible cargar las órdenes en producción');
        }
      },
    });
  }

  abrirOrden(id: string): void {
    this.consultaCalidad?.unsubscribe();
    this.cargandoCalidad.set(false);
    this.calidad.set(null);
    this.errorCalidad.set('');
    this.cargando.set(true);
    this.api.obtener(id).subscribe({
      next: (respuesta) => {
        this.aplicarDetalle(respuesta.data);
        this.cargarCalidad(id);
        this.seccion.set('produccion');
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.mostrarError(error, 'No fue posible abrir el control de la orden');
      },
    });
  }

  cerrarDetalle(): void {
    this.consultaCalidad?.unsubscribe();
    this.cargandoCalidad.set(false);
    this.detalle.set(null);
    this.cantidades.set({});
    this.calidad.set(null);
  }

  cambiarEstadoBandeja(estado: 'LISTA_PRODUCCION' | 'EN_PRODUCCION' | 'FINALIZADA'): void {
    this.estadoBandeja.set(estado);
    this.cargarOrdenes(this.busqueda.value);
  }

  async abrirCierreProduccion(): Promise<void> {
    const ordenId = this.detalle()?.orden.id;
    if (!ordenId || !this.puedeCerrarProduccion || !this.produccionListaParaCerrar) return;
    this.preparandoCierre.set(true);
    try {
      const respuesta = await firstValueFrom(this.api.prepararCierre(ordenId));
      this.preparacionCierre.set(respuesta.data);
      this.bodegaCierreId.set(respuesta.data.bodegaDefault.id);
      this.fechasCierre.set(
        Object.fromEntries(
          respuesta.data.resultados.map((resultado) => [
            resultado.id,
            resultado.fechaVencimientoFinal || '',
          ]),
        ),
      );
      this.modalCierre.set(true);
    } catch (error) {
      this.mostrarError(error, 'No fue posible preparar el cierre de producción');
    } finally {
      this.preparandoCierre.set(false);
    }
  }

  cerrarModalCierre(): void {
    if (!this.cerrandoProduccion()) this.modalCierre.set(false);
  }

  actualizarFechaCierre(resultadoId: string, evento: Event): void {
    this.fechasCierre.update((fechas) => ({
      ...fechas,
      [resultadoId]: (evento.target as HTMLInputElement).value,
    }));
  }

  async confirmarCierreProduccion(): Promise<void> {
    const detalle = this.detalle();
    const preparacion = this.preparacionCierre();
    if (!detalle || !preparacion || !this.bodegaCierreId()) return;
    if (preparacion.resultados.some((resultado) => !this.fechasCierre()[resultado.id])) {
      await alertasProduccion.fire({
        icon: 'warning',
        title: 'Faltan fechas de vencimiento',
        text: 'Confirma la fecha de vencimiento final de todos los productos terminados.',
      });
      return;
    }
    const confirmacion = await alertasProduccion.fire({
      icon: 'warning',
      title: '¿Cerrar la producción?',
      text: detalle.orden.produccionParcial
        ? 'La OT quedará finalizada con las entradas ya registradas en los parciales.'
        : 'Se generará la entrada de producto fabricado y la orden quedará finalizada.',
      showCancelButton: true,
      confirmButtonText: 'Sí, cerrar producción',
      cancelButtonText: 'Volver',
      confirmButtonColor: '#247044',
    });
    if (!confirmacion.isConfirmed) return;

    this.cerrandoProduccion.set(true);
    try {
      const respuesta = await firstValueFrom(
        this.api.cerrarProduccion(detalle.orden.id, {
          bodegaId: this.bodegaCierreId(),
          resultados: preparacion.resultados.map((resultado) => ({
            resultadoProduccionId: resultado.id,
            fechaVencimientoFinal: this.fechasCierre()[resultado.id],
          })),
        }),
      );
      this.aplicarDetalle(respuesta.data);
      this.modalCierre.set(false);
      await alertasProduccion.fire({
        icon: 'success',
        title: 'Producción finalizada',
        text: respuesta.data.orden.produccionParcial
          ? 'La OT quedó finalizada.'
          : `Se generó la entrada ${respuesta.data.orden.movimientoEntrada?.numeroDocumento}.`,
      });
    } catch (error) {
      this.mostrarError(error, 'No fue posible cerrar la producción');
    } finally {
      this.cerrandoProduccion.set(false);
    }
  }

  private aplicarContextoCalidad(contexto: ContextoCalidadProduccion): void {
    this.calidad.set(contexto);
    this.detalle.update((detalle) =>
      detalle ? { ...detalle, estadoCalidad: contexto.estadoCalidad } : null,
    );
    this.errorCalidad.set('');
  }

  cargarCalidad(ordenId = this.detalle()?.orden.id, forzar = false): void {
    if (forzar) {
      this.consultaCalidad?.unsubscribe();
      this.cargandoCalidad.set(false);
    }
    if (!ordenId || this.cargandoCalidad()) return;
    this.cargandoCalidad.set(true);
    this.consultaCalidad = this.api
      .obtenerCalidad(ordenId)
      .pipe(takeUntil(this.destruir$))
      .subscribe({
        next: (respuesta) => {
          if (this.detalle()?.orden.id === ordenId) this.aplicarContextoCalidad(respuesta.data);
          this.cargandoCalidad.set(false);
        },
        error: () => {
          this.cargandoCalidad.set(false);
          if (this.detalle()?.orden.id === ordenId)
            this.errorCalidad.set(
              'No fue posible actualizar Calidad. Intenta nuevamente antes de cerrar la orden.',
            );
        },
      });
  }

  async solicitarInspeccion(): Promise<void> {
    const ordenId = this.detalle()?.orden.id;
    const formatoId = this.formatoCalidadId();
    if (!ordenId || !formatoId || !this.puedeSolicitarInspecciones || this.solicitandoCalidad())
      return;
    this.solicitandoCalidad.set(true);
    try {
      await firstValueFrom(
        this.api.solicitarInspeccion(ordenId, {
          formatoId,
          productoId: this.productoCalidadId() || null,
        }),
      );
      this.formatoCalidadId.set('');
      this.cargarCalidad(ordenId, true);
      await Swal.fire({
        icon: 'success',
        title: 'Solicitud enviada a Calidad',
        text: 'La inspección ya fue solicitada al área de Calidad. El equipo la realizará y cerrará; aquí verás su avance y la liberación de la orden.',
        confirmButtonText: 'Entendido',
      });
    } catch (error) {
      this.mostrarError(error, 'No fue posible solicitar la inspección');
    } finally {
      this.solicitandoCalidad.set(false);
    }
  }

  abrirInspeccion(id: string): void {
    if (!this.puedeAbrirInspecciones) return;
    const ordenId = this.detalle()?.orden.id;
    void this.router.navigate(['/calidad/inspecciones', id], {
      queryParams: { origen: 'produccion', ordenId },
    });
  }

  actualizarCantidad(productoId: string, evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    this.cantidades.update((actuales) => ({
      ...actuales,
      [productoId]: valor === '' ? null : this.redondear(valor),
    }));
  }

  get puedeIniciarProduccion(): boolean {
    return (
      this.detalle()?.orden.estado === 'LISTA_PRODUCCION' &&
      this.session.hasPermission('produccion.control.editar')
    );
  }

  actualizarFechaInicio(productoId: string, evento: Event): void {
    this.fechasInicio.update((fechas) => ({
      ...fechas,
      [productoId]: (evento.target as HTMLInputElement).value,
    }));
  }

  async iniciarProduccion(): Promise<void> {
    const detalle = this.detalle();
    if (!detalle || !this.puedeIniciarProduccion || this.guardando()) return;
    const resultados = detalle.resultados.map((r) => ({
      productoTerminadoId: r.productoTerminadoId,
      fechaVencimiento: this.fechasInicio()[r.productoTerminadoId],
    }));
    if (resultados.some((r) => !r.fechaVencimiento)) {
      await alertasProduccion.fire({
        icon: 'warning',
        title: 'Diligencia el vencimiento de todos los PT',
      });
      return;
    }
    this.guardando.set(true);
    try {
      const respuesta = await firstValueFrom(
        this.api.iniciarProduccion(detalle.orden.id, resultados),
      );
      this.aplicarDetalle(respuesta.data);
      this.cargarCalidad();
    } catch (error) {
      this.mostrarError(error, 'No fue posible iniciar producción');
    } finally {
      this.guardando.set(false);
    }
  }

  async registrarParcial(productoId: string): Promise<void> {
    const detalle = this.detalle();
    const cantidad = this.cantidades()[productoId];
    if (!detalle || !this.puedeEditarProduccion || this.guardando()) return;
    if (!cantidad || !Number.isFinite(cantidad) || cantidad <= 0) {
      await alertasProduccion.fire({
        icon: 'warning',
        title: 'Ingresa una cantidad mayor que cero',
      });
      return;
    }
    const resultado = detalle.resultados.find((item) => item.productoTerminadoId === productoId);
    if (!resultado) return;
    const nuevoTotal = this.redondear(Number(resultado.cantidadProducida) + cantidad);
    const exceso = this.redondear(nuevoTotal - Number(resultado.cantidadPlaneada));
    const unidad = resultado.unidadMedida.simbolo;
    this.guardando.set(true);
    try {
      if (exceso > 0) {
        const confirmacion = await alertasProduccion.fire({
          icon: 'warning',
          title: 'La producción superará lo planeado',
          text: `Planeado: ${resultado.cantidadPlaneada} ${unidad}. Producido acumulado: ${resultado.cantidadProducida} ${unidad}. Nuevo parcial: ${cantidad} ${unidad}. Nuevo total: ${nuevoTotal} ${unidad}. Con este registro la producción superará lo planeado en ${exceso} ${unidad}. Verifica la cantidad antes de continuar.`,
          showCancelButton: true,
          cancelButtonText: 'Volver',
          confirmButtonText: 'Confirmar de todas formas',
          focusCancel: true,
        });
        if (!confirmacion.isConfirmed) return;
      }
      const respuesta = await firstValueFrom(
        this.api.registrarParcial(detalle.orden.id, productoId, cantidad),
      );
      this.aplicarDetalle(respuesta.data);
      const agotados = respuesta.data.advertenciasPep || [];
      await alertasProduccion.fire({
        icon: agotados.length ? 'warning' : 'success',
        title: 'Producción parcial registrada',
        text: agotados.length
          ? 'Se consumió únicamente el saldo disponible. Componentes agotados en PEP para esta orden: ' +
            agotados
              .map(
                (mp) =>
                  `${mp.producto}: requerido ${mp.requerido} ${mp.unidad}, consumido ${mp.consumido} ${mp.unidad}, faltante teórico ${mp.faltante} ${mp.unidad}`,
              )
              .join('; ')
          : 'El parcial y sus movimientos quedaron registrados.',
      });
    } catch (error) {
      this.mostrarError(error, 'No fue posible registrar el parcial');
    } finally {
      this.guardando.set(false);
    }
  }

  async guardarProduccion(): Promise<void> {
    const detalle = this.detalle();
    if (!detalle || !this.puedeEditarProduccion) return;
    const resultados = detalle.resultados.map((item) => ({
      productoTerminadoId: item.productoTerminadoId,
      cantidadProducida: this.cantidades()[item.productoTerminadoId],
    }));
    if (resultados.some((item) => item.cantidadProducida === null || item.cantidadProducida! < 0)) {
      await alertasProduccion.fire({
        icon: 'warning',
        title: 'Revisa las cantidades',
        text: 'Todos los productos deben tener una cantidad producida mayor o igual a cero.',
      });
      return;
    }
    this.guardando.set(true);
    try {
      const respuesta = await firstValueFrom(
        this.api.guardarResultados(detalle.orden.id, {
          resultados: resultados.map((item) => ({
            productoTerminadoId: item.productoTerminadoId,
            cantidadProducida: this.redondear(item.cantidadProducida),
          })),
        }),
      );
      this.aplicarDetalle(respuesta.data);
      await alertasProduccion.fire({
        icon: 'success',
        title: 'Producción guardada',
        text: 'Las cantidades reales quedaron registradas correctamente.',
      });
    } catch (error) {
      this.mostrarError(error, 'No fue posible guardar la producción real');
    } finally {
      this.guardando.set(false);
    }
  }

  abrirNuevaMerma(): void {
    this.mermaEditandoId.set(null);
    this.tipoMerma.set('MP');
    this.productoMermaId.set('');
    this.cantidadMerma.set(null);
    this.formularioMerma.reset({
      tipoMerma: 'MP',
      productoId: '',
      cantidad: null,
      motivoMermaId: '',
      observacion: '',
    });
    this.modalMerma.set(true);
  }

  editarMerma(merma: MermaProduccion): void {
    this.mermaEditandoId.set(merma.id);
    this.tipoMerma.set(merma.tipoMerma);
    this.formularioMerma.setValue({
      tipoMerma: merma.tipoMerma,
      productoId: merma.productoId,
      cantidad: Number(merma.cantidad),
      motivoMermaId: merma.motivoMermaId,
      observacion: merma.observacion || '',
    });
    this.modalMerma.set(true);
  }

  cerrarModalMerma(): void {
    if (!this.guardando()) this.modalMerma.set(false);
  }

  async guardarMerma(): Promise<void> {
    const detalle = this.detalle();
    if (!detalle || this.formularioMerma.invalid) {
      this.formularioMerma.markAllAsTouched();
      return;
    }

    const valor = this.formularioMerma.getRawValue();
    const payload: GuardarMermaPayload = {
      tipoMerma: valor.tipoMerma,
      productoId: valor.productoId,
      cantidad: this.redondear(valor.cantidad),
      motivoMermaId: valor.motivoMermaId,
      observacion: valor.observacion.trim() || null,
    };
    this.guardando.set(true);
    try {
      const mermaId = this.mermaEditandoId();
      if (mermaId) {
        const respuesta = await firstValueFrom(
          this.api.actualizarMerma(detalle.orden.id, mermaId, payload),
        );
        this.aplicarDetalle(respuesta.data);
      } else {
        await firstValueFrom(this.api.crearMerma(detalle.orden.id, payload));
        await this.recargarDetalle();
      }
      this.modalMerma.set(false);
      await alertasProduccion.fire({
        icon: 'success',
        title: 'Merma guardada',
        text: 'El registro quedó asociado a la orden de producción.',
      });
    } catch (error) {
      this.mostrarError(error, 'No fue posible guardar la merma');
    } finally {
      this.guardando.set(false);
    }
  }

  async eliminarMerma(merma: MermaProduccion): Promise<void> {
    const detalle = this.detalle();
    if (!detalle) return;
    const confirmacion = await alertasProduccion.fire({
      icon: 'warning',
      title: '¿Eliminar registro de merma?',
      text: `${merma.producto.nombre}: ${Number(merma.cantidad)} ${merma.unidadMedida.simbolo}`,
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2f7075',
    });
    if (!confirmacion.isConfirmed) return;
    try {
      await firstValueFrom(this.api.eliminarMerma(detalle.orden.id, merma.id));
      await this.recargarDetalle();
      await alertasProduccion.fire({ icon: 'success', title: 'Merma eliminada', timer: 1500 });
    } catch (error) {
      this.mostrarError(error, 'No fue posible eliminar la merma');
    }
  }

  totalPlaneado(orden: OrdenControlResumen): number {
    return this.redondear(orden.detalles.reduce((total, item) => total + Number(item.cantidad), 0));
  }

  nombresProductos(orden: OrdenControlResumen): string {
    return orden.detalles.map((item) => item.productoTerminado.nombre).join(', ');
  }

  unidadResumen(): string {
    const unidades = new Set(this.detalle()?.resultados.map((item) => item.unidadMedida.simbolo));
    return unidades.size === 1 ? [...unidades][0] || '' : 'unidades mixtas';
  }

  private aplicarDetalle(detalle: DetalleControlProduccion): void {
    this.detalle.set(detalle);
    this.fechasInicio.set({});
    this.cantidades.set(
      Object.fromEntries(
        detalle.resultados.map((item) => [
          item.productoTerminadoId,
          detalle.orden.produccionParcial ? null : this.redondear(item.cantidadProducida),
        ]),
      ),
    );
  }

  async actualizarSolicitudes(): Promise<void> {
    try {
      await this.recargarDetalle();
    } catch (error) {
      this.mostrarError(error, 'No fue posible actualizar los saldos de la orden');
    }
  }

  private async recargarDetalle(): Promise<void> {
    const id = this.detalle()?.orden.id;
    if (!id) return;
    const respuesta = await firstValueFrom(this.api.obtener(id));
    if (id !== this.detalle()?.orden.id) return;
    this.aplicarDetalle(respuesta.data);
  }

  private mostrarError(error: unknown, respaldo: string): void {
    const respuesta = error as {
      error?: {
        message?: string;
        errors?:
          | { mermaMaximaDisponible?: number }
          | Array<{ producto: string; requerido: number; disponible: number; faltante: number }>;
      };
    };
    const datos = respuesta.error?.errors;
    const disponible = !Array.isArray(datos) ? datos?.mermaMaximaDisponible : undefined;
    const faltantes = Array.isArray(datos)
      ? datos
          .map(
            (d) =>
              `${d.producto}: requerido ${d.requerido}, disponible ${d.disponible}, faltante ${d.faltante}`,
          )
          .join('\n')
      : '';
    alertasProduccion.fire({
      icon: 'error',
      title: 'No fue posible completar la acción',
      text:
        (faltantes ? `${respuesta.error?.message}\n${faltantes}` : respuesta.error?.message) ||
        (disponible !== undefined ? `${respaldo}. Disponible: ${disponible}` : respaldo),
    });
  }

  private redondear(valor: number | string | null): number {
    return Number(Number(valor ?? 0).toFixed(6));
  }
}
