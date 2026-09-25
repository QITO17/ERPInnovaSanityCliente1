import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { Subject, debounceTime, distinctUntilChanged, firstValueFrom, takeUntil } from 'rxjs';
import Swal from 'sweetalert2';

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

@Component({
  selector: 'app-control-produccion',
  standalone: true,
  imports: [
    CommonModule,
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
  private readonly api = inject(ControlProduccionService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly destruir$ = new Subject<void>();

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly ordenes = signal<OrdenControlResumen[]>([]);
  readonly detalle = signal<DetalleControlProduccion | null>(null);
  readonly cantidades = signal<Record<string, number | null>>({});
  readonly seccion = signal<'produccion' | 'mermas' | 'calidad'>('produccion');
  readonly calidad = signal<ContextoCalidadProduccion | null>(null);
  readonly formatoCalidadId = signal('');
  readonly productoCalidadId = signal('');
  readonly modalMerma = signal(false);
  readonly modalCierre = signal(false);
  readonly preparandoCierre = signal(false);
  readonly cerrandoProduccion = signal(false);
  readonly preparacionCierre = signal<PreparacionCierreProduccion | null>(null);
  readonly fechasCierre = signal<Record<string, string>>({});
  readonly bodegaCierreId = signal('');
  readonly estadoBandeja = signal<'EN_PRODUCCION' | 'FINALIZADA'>('EN_PRODUCCION');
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
      (total, item) => total + Number(this.cantidades()[item.productoTerminadoId] ?? 0),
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
      mermaMaximaDisponible: Math.max(0, this.redondear(planeado - producido - mermaRegistrada)),
      unidad: resultado.unidadMedida.simbolo,
    };
  });

  readonly mermaSuperaMaximo = computed(() => {
    const estado = this.estadoMermaPt();
    const cantidad = this.cantidadMerma();
    return Boolean(
      estado && cantidad !== null && this.redondear(cantidad) > estado.mermaMaximaDisponible,
    );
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

  get puedeVerInspecciones(): boolean {
    return this.session.hasPermission('inspecciones.ver');
  }

  get puedeCrearInspecciones(): boolean {
    return (
      this.detalle()?.orden.estado === 'EN_PRODUCCION' &&
      this.session.hasPermission('inspecciones.crear')
    );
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
      resultados.every(
        (resultado) => resultado.registrado && Number(resultado.cantidadProducida) > 0,
      )
    );
  }

  ngOnInit(): void {
    this.cargarOrdenes();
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

  cargarOrdenes(buscar = ''): void {
    this.cargando.set(true);
    this.api.listar(buscar, this.estadoBandeja()).subscribe({
      next: (respuesta) => {
        this.ordenes.set(respuesta.data);
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.mostrarError(error, 'No fue posible cargar las órdenes en producción');
      },
    });
  }

  abrirOrden(id: string): void {
    this.cargando.set(true);
    this.api.obtener(id).subscribe({
      next: (respuesta) => {
        this.aplicarDetalle(respuesta.data);
        if (respuesta.data.orden.estado === 'EN_PRODUCCION' && this.puedeVerInspecciones) {
          this.cargarCalidad(id);
        } else {
          this.calidad.set(null);
        }
        this.seccion.set('produccion');
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.mostrarError(error, 'No fue posible abrir el control de la OT');
      },
    });
  }

  cerrarDetalle(): void {
    this.detalle.set(null);
    this.cantidades.set({});
    this.calidad.set(null);
  }

  cambiarEstadoBandeja(estado: 'EN_PRODUCCION' | 'FINALIZADA'): void {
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
            resultado.fechaVencimientoFinal || resultado.fechaVencimientoSugerida || '',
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

  fechaPosteriorSugerida(resultadoId: string, sugerida: string | null): boolean {
    const final = this.fechasCierre()[resultadoId];
    return Boolean(final && sugerida && final > sugerida);
  }

  async confirmarCierreProduccion(): Promise<void> {
    const detalle = this.detalle();
    const preparacion = this.preparacionCierre();
    if (!detalle || !preparacion || !this.bodegaCierreId()) return;
    if (preparacion.resultados.some((resultado) => !this.fechasCierre()[resultado.id])) {
      await Swal.fire({
        icon: 'warning',
        title: 'Faltan fechas de vencimiento',
        text: 'Confirma la fecha de vencimiento final de todos los productos terminados.',
      });
      return;
    }
    const confirmacion = await Swal.fire({
      icon: 'warning',
      title: '¿Cerrar la producción?',
      text: 'Se generará la entrada real de producto terminado y la OT quedará finalizada. Esta acción no se puede repetir.',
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
      await Swal.fire({
        icon: 'success',
        title: 'Producción finalizada',
        text: `Se generó la entrada ${respuesta.data.orden.movimientoEntrada?.numeroDocumento}.`,
      });
    } catch (error) {
      this.mostrarError(error, 'No fue posible cerrar la producción');
    } finally {
      this.cerrandoProduccion.set(false);
    }
  }

  cargarCalidad(ordenId = this.detalle()?.orden.id): void {
    if (!ordenId || !this.puedeVerInspecciones) return;
    this.api.obtenerCalidad(ordenId).subscribe({
      next: (respuesta) => this.calidad.set(respuesta.data),
      error: (error) => this.mostrarError(error, 'No fue posible cargar la calidad de la OT'),
    });
  }

  async iniciarInspeccion(): Promise<void> {
    const ordenId = this.detalle()?.orden.id;
    const formatoId = this.formatoCalidadId();
    if (!ordenId || !formatoId || !this.puedeCrearInspecciones) return;
    try {
      const respuesta = await firstValueFrom(
        this.api.iniciarInspeccion(ordenId, {
          formatoId,
          productoId: this.productoCalidadId() || null,
        }),
      );
      await this.router.navigate(['/calidad/inspecciones', respuesta.data.id], {
        queryParams: { origen: 'produccion', ordenId },
      });
    } catch (error) {
      this.mostrarError(error, 'No fue posible iniciar la inspección');
    }
  }

  abrirInspeccion(id: string): void {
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

  async guardarProduccion(): Promise<void> {
    const detalle = this.detalle();
    if (!detalle || !this.puedeEditarProduccion) return;
    const resultados = detalle.resultados.map((item) => ({
      productoTerminadoId: item.productoTerminadoId,
      cantidadProducida: this.cantidades()[item.productoTerminadoId],
    }));
    if (resultados.some((item) => item.cantidadProducida === null || item.cantidadProducida! < 0)) {
      await Swal.fire({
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
      await Swal.fire({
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
    if (this.mermaSuperaMaximo()) {
      await Swal.fire({
        icon: 'warning',
        title: 'La merma supera el máximo disponible',
        text: `Puedes registrar máximo ${this.estadoMermaPt()?.mermaMaximaDisponible} ${this.estadoMermaPt()?.unidad}.`,
      });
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
      await Swal.fire({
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
    const confirmacion = await Swal.fire({
      icon: 'warning',
      title: '¿Eliminar registro de merma?',
      text: `${merma.producto.nombre}: ${Number(merma.cantidad)} ${merma.unidadMedida.simbolo}`,
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#c53633',
    });
    if (!confirmacion.isConfirmed) return;
    try {
      await firstValueFrom(this.api.eliminarMerma(detalle.orden.id, merma.id));
      await this.recargarDetalle();
      await Swal.fire({ icon: 'success', title: 'Merma eliminada', timer: 1500 });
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
    this.cantidades.set(
      Object.fromEntries(
        detalle.resultados.map((item) => [
          item.productoTerminadoId,
          this.redondear(item.cantidadProducida),
        ]),
      ),
    );
  }

  private async recargarDetalle(): Promise<void> {
    const id = this.detalle()?.orden.id;
    if (!id) return;
    const respuesta = await firstValueFrom(this.api.obtener(id));
    this.aplicarDetalle(respuesta.data);
  }

  private mostrarError(error: unknown, respaldo: string): void {
    const respuesta = error as {
      error?: { message?: string; errors?: { mermaMaximaDisponible?: number } };
    };
    const disponible = respuesta.error?.errors?.mermaMaximaDisponible;
    Swal.fire({
      icon: 'error',
      title: 'No fue posible completar la acción',
      text:
        respuesta.error?.message ||
        (disponible !== undefined ? `${respaldo}. Disponible: ${disponible}` : respaldo),
    });
  }

  private redondear(valor: number | string | null): number {
    return Number(Number(valor ?? 0).toFixed(6));
  }
}
