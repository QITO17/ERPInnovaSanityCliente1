import { tonoEstado, textoEstado } from '../../../../shared/estado';
import { CommonModule } from '@angular/common';
import { MaestroEncabezado } from '../../../maestros/shared/maestro-encabezado';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { firstValueFrom, forkJoin } from 'rxjs';
import Swal from 'sweetalert2';
import { SolicitudesMpComponent } from '../../components/solicitudes-mp/solicitudes-mp.component';

import { SessionService } from '../../../../core/auth/session.service';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import {
  DetalleEditorOrden,
  GuardarOrdenPayload,
  LoteDisponible,
  LoteSimulacion,
  OrdenProduccion,
  ProductoTerminadoOrden,
} from '../../models/orden-produccion.model';
import { OrdenesProduccionService } from '../../services/ordenes-produccion.service';

@Component({
  selector: 'app-ordenes-produccion',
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
    MatTooltipModule,
  ],
  templateUrl: './ordenes-produccion.component.html',
  styleUrl: './ordenes-produccion.component.scss',
})
export class OrdenesProduccionComponent implements OnInit {
  readonly tonoEstado = tonoEstado;
  readonly textoEstado = textoEstado;
  private readonly api = inject(OrdenesProduccionService);
  private readonly session = inject(SessionService);

  readonly vista = signal<'ordenes' | 'solicitudes'>('ordenes');
  readonly tipoOrden = signal<'OP' | 'OS'>('OP');
  readonly solicitudesPendientes = signal(0);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly simulando = signal(false);
  readonly confirmandoSalida = signal(false);
  readonly cancelando = signal(false);
  readonly productosTerminados = signal<ProductoTerminadoOrden[]>([]);
  readonly ordenes = signal<OrdenProduccion[]>([]);
  readonly ordenActual = signal<OrdenProduccion | null>(null);
  readonly detallesEditor = signal<DetalleEditorOrden[]>([]);
  readonly busquedaPt = signal('');
  readonly filtroBandeja = signal<string>('ACTIVAS');
  readonly busquedaOrden = signal('');
  readonly fechaDesde = signal('');
  readonly fechaHasta = signal('');
  readonly productoFiltro = signal('');
  readonly estadosOrden = [
    { valor: 'ACTIVAS', nombre: 'Activas' },
    { valor: 'TODAS', nombre: 'Todas' },
    { valor: 'BORRADOR', nombre: 'Borrador' },
    { valor: 'SIMULADA', nombre: 'Simulada' },
    { valor: 'LISTA_PRODUCCION', nombre: 'Lista para producción' },
    { valor: 'EN_PRODUCCION', nombre: 'En producción' },
    { valor: 'FINALIZADA', nombre: 'Finalizada' },
    { valor: 'CANCELADA', nombre: 'Cancelada' },
  ];
  readonly lotesPorAsignacion = signal<Record<string, LoteDisponible[]>>({});
  readonly observaciones = new FormControl<string>('', { nonNullable: true });

  readonly productosFiltrados = computed(() => {
    const termino = this.busquedaPt().trim().toLocaleLowerCase();
    return this.productosTerminados().filter(
      (producto) =>
        (producto.tipoProducto || 'PT') === (this.tipoOrden() === 'OS' ? 'SE' : 'PT') &&
        `${producto.codigo} ${producto.nombre}`.toLocaleLowerCase().includes(termino),
    );
  });

  readonly resumenSimulacion = computed(() => {
    const detalles = this.ordenActual()?.simulacion?.detalles ?? [];
    return {
      productosTerminados: this.ordenActual()?.detalles.length ?? 0,
      materiasPrimas: detalles.length,
      completas: detalles.filter((detalle) => Number(detalle.cantidadFaltante) === 0).length,
      conFaltante: detalles.filter((detalle) => Number(detalle.cantidadFaltante) > 0).length,
    };
  });

  get editable(): boolean {
    const orden = this.ordenActual();
    return orden
      ? orden.estado === 'BORRADOR' && this.session.hasPermission('produccion.editar')
      : this.puedeCrear;
  }

  get puedeCrear(): boolean {
    return this.session.hasPermission('produccion.crear');
  }
  get ocupada(): boolean {
    return (
      this.cargando() ||
      this.guardando() ||
      this.simulando() ||
      this.confirmandoSalida() ||
      this.cancelando()
    );
  }

  get puedeGuardarBorrador(): boolean {
    return this.ordenActual()
      ? this.session.hasPermission('produccion.editar')
      : this.session.hasPermission('produccion.crear');
  }

  get puedeSimular(): boolean {
    return this.session.hasPermission('produccion.editar');
  }

  get puedeConfirmarSalida(): boolean {
    return this.session.hasPermission('produccion.confirmar_salida_mp');
  }

  get puedeCancelar(): boolean {
    return this.session.hasPermission('produccion.orden.cancelar');
  }

  ngOnInit(): void {
    this.cargarInicial();
  }

  private cargarInicial(): void {
    this.cargando.set(true);
    forkJoin({ catalogos: this.api.catalogos(), ordenes: this.consultarOrdenes() }).subscribe({
      next: ({ catalogos, ordenes }) => {
        this.productosTerminados.set(catalogos.data);
        this.ordenes.set(ordenes.data);
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.mostrarError(error, 'No fue posible cargar las órdenes de producción');
      },
    });
  }

  nuevaOrden(): void {
    if (!this.puedeCrear || this.ocupada) return;
    this.vista.set('ordenes');
    if (this.filtroBandeja() === 'CANCELADA') {
      this.cambiarFiltroBandeja('ACTIVAS');
    }
    this.limpiarEditor();
  }

  private limpiarEditor(): void {
    this.ordenActual.set(null);
    this.detallesEditor.set([]);
    this.observaciones.setValue('');
    this.lotesPorAsignacion.set({});
  }
  async cambiarTipoOrden(tipo: 'OP' | 'OS'): Promise<void> {
    if (
      tipo === this.tipoOrden() ||
      this.guardando() ||
      this.simulando() ||
      this.confirmandoSalida() ||
      this.cancelando() ||
      this.cargando()
    )
      return;
    if (!this.ordenActual() && this.detallesEditor().length) {
      const r = await Swal.fire({
        title: '¿Cambiar de tipo de orden?',
        text: 'Los productos agregados sin guardar se retirarán. OP y OS se registran por separado.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Cambiar',
        cancelButtonText: 'Continuar aquí',
      });
      if (!r.isConfirmed) return;
    }
    this.tipoOrden.set(tipo);
    this.productoFiltro.set('');
    this.busquedaPt.set('');
    this.vista.set('ordenes');
    this.cambiarFiltroBandeja('ACTIVAS');
  }

  cambiarFiltroBandeja(filtro: string): void {
    if (this.fechaDesde() && this.fechaHasta() && this.fechaDesde() > this.fechaHasta()) {
      this.mostrarError(
        { error: { message: 'La fecha final debe ser igual o posterior a la inicial.' } },
        'Revisa las fechas',
      );
      return;
    }
    this.filtroBandeja.set(filtro);
    this.limpiarEditor();
    this.cargando.set(true);
    this.consultarOrdenes().subscribe({
      next: (response) => {
        this.ordenes.set(response.data);
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.mostrarError(error, 'No fue posible filtrar las órdenes de producción');
      },
    });
  }

  private consultarOrdenes() {
    return this.api.listar(this.filtroBandeja(), this.busquedaOrden().trim(), {
      fechaDesde: this.fechaDesde(),
      fechaHasta: this.fechaHasta(),
      productoId: this.productoFiltro(),
      tipoOrden: this.tipoOrden(),
    });
  }

  limpiarFiltros(): void {
    this.busquedaOrden.set('');
    this.fechaDesde.set('');
    this.fechaHasta.set('');
    this.productoFiltro.set('');
    this.cambiarFiltroBandeja('ACTIVAS');
  }

  abrirOrden(id: string): void {
    if (this.ocupada) return;
    this.cargando.set(true);
    this.api.obtener(id).subscribe({
      next: (response) => {
        this.aplicarOrden(response.data);
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.mostrarError(error, 'No fue posible consultar la orden');
      },
    });
  }

  private aplicarOrden(orden: OrdenProduccion): void {
    this.tipoOrden.set(orden.tipoOrden || 'OP');
    this.ordenActual.set(orden);
    this.detallesEditor.set(
      orden.detalles.map((detalle) => ({
        producto: detalle.productoTerminado,
        cantidad: Number(detalle.cantidad),
      })),
    );
    this.observaciones.setValue(orden.observaciones ?? '');
    this.lotesPorAsignacion.set({});
  }

  estaAgregado(productoId: string): boolean {
    return this.detallesEditor().some((detalle) => detalle.producto.id === productoId);
  }

  async agregarProducto(producto: ProductoTerminadoOrden): Promise<void> {
    if (
      !this.editable ||
      this.estaAgregado(producto.id) ||
      (producto.tipoProducto || 'PT') !== (this.tipoOrden() === 'OS' ? 'SE' : 'PT')
    )
      return;
    const resultado = await Swal.fire({
      title: `Agregar ${producto.nombre}`,
      text: `Indique la cantidad en ${producto.unidadMedida?.nombre || producto.unidadMedida?.simbolo || 'la unidad configurada del producto'}.`,
      inputLabel: `Cantidad (${producto.unidadMedida?.simbolo || producto.unidadMedida?.nombre || 'unidad configurada'})`,
      input: 'number',
      inputValue: '1',
      inputAttributes: { min: '0.000001', step: 'any' },
      showCancelButton: true,
      confirmButtonText: 'Agregar a la orden',
      cancelButtonText: 'Cancelar',
      inputValidator: (valor) =>
        !valor || Number(valor) <= 0 ? 'La cantidad debe ser mayor que cero.' : undefined,
      didOpen: (popup) => {
        const titulo = popup.querySelector<HTMLElement>('.swal2-title');
        if (titulo) {
          titulo.style.overflowWrap = 'anywhere';
          titulo.style.lineHeight = '1.25';
        }
      },
    });
    if (!resultado.isConfirmed) return;
    this.detallesEditor.update((detalles) => [
      ...detalles,
      { producto, cantidad: Number(resultado.value) },
    ]);
  }

  actualizarCantidad(indice: number, valor: string): void {
    if (!this.editable) return;
    const cantidad = Number(valor);
    this.detallesEditor.update((detalles) =>
      detalles.map((detalle, posicion) =>
        posicion === indice ? { ...detalle, cantidad } : detalle,
      ),
    );
  }

  quitarProducto(indice: number): void {
    if (!this.editable) return;
    this.detallesEditor.update((detalles) => detalles.filter((_, posicion) => posicion !== indice));
  }

  private payload(): GuardarOrdenPayload | null {
    if (
      !this.detallesEditor().length ||
      this.detallesEditor().some((detalle) => !(detalle.cantidad > 0))
    ) {
      void Swal.fire({
        title: 'Orden incompleta',
        text: `Agrega al menos un ${this.tipoOrden() === 'OS' ? 'semielaborado (SE)' : 'producto terminado (PT)'} y verifica las cantidades.`,
        icon: 'warning',
      });
      return null;
    }
    return {
      tipoOrden: this.tipoOrden(),
      observaciones: this.observaciones.value.trim() || null,
      detalles: this.detallesEditor().map((detalle) => ({
        productoTerminadoId: detalle.producto.id,
        cantidad: detalle.cantidad,
      })),
    };
  }

  async guardarBorrador(mostrarConfirmacion = true): Promise<OrdenProduccion | null> {
    if (!this.editable || !this.puedeGuardarBorrador || this.guardando()) {
      return this.ordenActual();
    }
    const body = this.payload();
    if (!body) return null;
    this.guardando.set(true);
    try {
      const actual = this.ordenActual();
      const response = await firstValueFrom(
        actual ? this.api.actualizar(actual.id, body) : this.api.crear(body),
      );
      this.aplicarOrden(response.data);
      await this.refrescarLista();
      if (mostrarConfirmacion) {
        void Swal.fire({
          title: 'Borrador guardado',
          text: response.message,
          icon: 'success',
          timer: 1600,
          showConfirmButton: false,
        });
      }
      return response.data;
    } catch (error) {
      this.mostrarError(error, 'No fue posible guardar la orden');
      return null;
    } finally {
      this.guardando.set(false);
    }
  }

  async simularMateriasPrimas(): Promise<void> {
    if (!this.puedeSimular || this.simulando()) return;
    let orden = this.ordenActual();
    if (orden && !['BORRADOR', 'SIMULADA'].includes(orden.estado)) return;
    if (!orden || orden.estado === 'BORRADOR') {
      orden = await this.guardarBorrador(false);
    }
    if (!orden) return;

    this.simulando.set(true);
    try {
      const response = await firstValueFrom(this.api.simular(orden.id));
      this.aplicarOrden(response.data);
      await this.refrescarLista();
      void Swal.fire({
        title: 'Simulación completada',
        text: 'Se guardaron las necesidades de MP y las sugerencias FEFO. No se modificó el inventario.',
        icon: 'success',
      });
    } catch (error) {
      this.mostrarError(error, 'No fue posible simular las materias primas');
    } finally {
      this.simulando.set(false);
    }
  }

  async eliminarBorrador(): Promise<void> {
    const orden = this.ordenActual();
    if (!orden || orden.estado !== 'BORRADOR' || !this.puedeSimular || this.ocupada) return;
    const confirmacion = await Swal.fire({
      title: '¿Eliminar este borrador?',
      text: 'La orden y sus productos agregados serán eliminados.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2f7075',
    });
    if (!confirmacion.isConfirmed) return;
    try {
      await firstValueFrom(this.api.eliminar(orden.id));
      this.limpiarEditor();
      await this.refrescarLista();
      void Swal.fire({
        title: 'Borrador eliminado',
        icon: 'success',
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (error) {
      this.mostrarError(error, 'No fue posible eliminar el borrador');
    }
  }

  async confirmarSalidaMp(): Promise<void> {
    const orden = this.ordenActual();
    if (
      !orden ||
      orden.estado !== 'SIMULADA' ||
      !this.puedeConfirmarSalida ||
      this.confirmandoSalida()
    ) {
      return;
    }
    const confirmacion = await Swal.fire({
      title: '¿Confirmar salida de materias primas?',
      text: 'Se trasladarán las materias primas seleccionadas a PRODUCTO EN PROCESO y la OT quedará lista para iniciar producción.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, confirmar salida',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2f7075',
    });
    if (!confirmacion.isConfirmed) return;

    this.confirmandoSalida.set(true);
    try {
      const response = await firstValueFrom(this.api.confirmarSalidaMp(orden.id));
      this.aplicarOrden(response.data);
      await this.refrescarLista();
      void Swal.fire({
        title: 'Salida confirmada',
        text: `Salida registrada: ${(response.data.movimientosSalida?.length ? response.data.movimientosSalida : [response.data.movimientoSalida]).map((m) => m?.numeroDocumento).join(', ')}.`,
        icon: 'success',
      });
    } catch (error) {
      this.mostrarError(error, 'No fue posible confirmar la salida de materias primas');
    } finally {
      this.confirmandoSalida.set(false);
    }
  }

  async cancelarOrden(): Promise<void> {
    const orden = this.ordenActual();
    if (
      !orden ||
      !['BORRADOR', 'SIMULADA'].includes(orden.estado) ||
      orden.movimientoSalidaId ||
      !this.puedeCancelar ||
      this.cancelando()
    ) {
      return;
    }

    const confirmacion = await Swal.fire({
      title: 'Cancelar OT',
      text: 'Esta OT quedará cancelada y no podrá continuar al proceso de producción.',
      icon: 'warning',
      input: 'textarea',
      inputLabel: 'Motivo de cancelación',
      inputPlaceholder: 'Explique por qué se cancela esta orden',
      inputAttributes: { maxlength: '2000' },
      showCancelButton: true,
      confirmButtonText: 'Confirmar cancelación',
      cancelButtonText: 'Volver',
      confirmButtonColor: '#2f7075',
      inputValidator: (valor) =>
        !valor?.trim() ? 'El motivo de cancelación es obligatorio.' : undefined,
    });
    if (!confirmacion.isConfirmed) return;

    this.cancelando.set(true);
    try {
      const response = await firstValueFrom(
        this.api.cancelar(orden.id, String(confirmacion.value).trim()),
      );
      this.aplicarOrden(response.data);
      await this.refrescarLista();
      void Swal.fire({
        title: 'OT cancelada',
        text: response.message,
        icon: 'success',
      });
    } catch (error) {
      this.mostrarError(error, 'No fue posible cancelar la OT');
    } finally {
      this.cancelando.set(false);
    }
  }

  cargarLotesDisponibles(lote: LoteSimulacion, abierto: boolean): void {
    const orden = this.ordenActual();
    if (!abierto || !orden || this.lotesPorAsignacion()[lote.id]) return;
    this.api.lotesDisponibles(orden.id, lote.id).subscribe({
      next: (response) =>
        this.lotesPorAsignacion.update((actuales) => ({
          ...actuales,
          [lote.id]: response.data,
        })),
      error: (error) => this.mostrarError(error, 'No fue posible consultar los lotes'),
    });
  }

  claveLote(lote: {
    bodegaId: string;
    lote?: string | null;
    fechaVencimiento?: string | null;
  }): string {
    return `${lote.bodegaId}|${lote.lote ?? ''}|${lote.fechaVencimiento ?? ''}`;
  }

  cambiarLote(lote: LoteSimulacion, clave: string): void {
    const orden = this.ordenActual();
    if (!orden || !this.puedeSimular || this.ocupada || clave === this.claveLote(lote)) return;
    const opcion = this.lotesPorAsignacion()[lote.id]?.find(
      (disponible) => this.claveLote(disponible) === clave,
    );
    if (!opcion) return;
    this.api
      .cambiarLote(orden.id, lote.id, {
        lote: opcion.lote ?? null,
        bodegaId: opcion.bodegaId,
        fechaVencimiento: opcion.fechaVencimiento ?? null,
      })
      .subscribe({
        next: (response) => {
          this.aplicarOrden(response.data);
          void Swal.fire({
            title: 'Lote actualizado',
            text: 'La selección manual quedó marcada como una excepción a FEFO.',
            icon: 'success',
            timer: 1800,
            showConfirmButton: false,
          });
        },
        error: (error) => this.mostrarError(error, 'No fue posible cambiar el lote'),
      });
  }

  formatearCantidad(valor: number | string): string {
    return Number(valor).toLocaleString('es-CO', { maximumFractionDigits: 6 });
  }

  etiquetaEstado(estado: OrdenProduccion['estado']): string {
    if (estado === 'LISTA_PRODUCCION') return 'Lista para producción';
    if (estado === 'FINALIZADA') return 'Finalizada';
    if (estado === 'EN_PRODUCCION') return 'En producción';
    if (estado === 'CANCELADA') return 'Cancelada';
    return estado === 'SIMULADA' ? 'Simulada' : 'Borrador';
  }

  private async refrescarLista(): Promise<void> {
    const response = await firstValueFrom(this.consultarOrdenes());
    this.ordenes.set(response.data);
  }
  async actualizarTrasSolicitud(): Promise<void> {
    const id = this.ordenActual()?.id;
    try {
      await this.refrescarLista();
      if (id && id === this.ordenActual()?.id) {
        const respuesta = await firstValueFrom(this.api.obtener(id));
        if (id === this.ordenActual()?.id) this.aplicarOrden(respuesta.data);
      }
    } catch (error) {
      this.mostrarError(error, 'No fue posible actualizar los movimientos de MP');
    }
  }

  private mostrarError(error: unknown, titulo: string): void {
    const respuesta = error as { error?: { message?: string } };
    void Swal.fire({
      title: titulo,
      text: respuesta?.error?.message ?? 'Inténtalo nuevamente.',
      icon: 'error',
      didOpen: (popup) => {
        const tituloDialogo = popup.querySelector<HTMLElement>('.swal2-title');
        const mensajeDialogo = popup.querySelector<HTMLElement>('.swal2-html-container');

        if (tituloDialogo) {
          tituloDialogo.style.padding = '0 1rem';
          tituloDialogo.style.lineHeight = '1.25';
          tituloDialogo.style.overflowWrap = 'anywhere';
        }
        if (mensajeDialogo) {
          mensajeDialogo.style.lineHeight = '1.45';
          mensajeDialogo.style.overflowWrap = 'anywhere';
          mensajeDialogo.style.whiteSpace = 'normal';
        }
      },
    });
  }
}
