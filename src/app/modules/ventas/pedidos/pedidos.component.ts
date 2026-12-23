import { tonoEstado, textoEstado } from '../../../shared/estado';
import { CommonModule } from '@angular/common';
import { MaestroEncabezado } from '../../maestros/shared/maestro-encabezado';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatDialog } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { PedidoDetalleDialogComponent } from './pedido-detalle-dialog.component';
import { MatSelectModule } from '@angular/material/select';
import Swal from 'sweetalert2';
import { AppHeader } from '../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../layouts/components/app-footer/app-footer';
import { SessionService } from '../../../core/auth/session.service';
import {
  ClientePedido,
  LineaCarrito,
  PedidoVenta,
  ProductoDisponible,
  LoteDisponible,
} from './pedidos.model';
import { PedidosService } from './pedidos.service';

@Component({
  selector: 'app-pedidos-venta',
  standalone: true,
  imports: [
    MaestroEncabezado,
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTabsModule,
    AppHeader,
    AppFooter,
  ],
  templateUrl: './pedidos.component.html',
  styleUrl: './pedidos.component.scss',
})
export class PedidosVentaComponent implements OnInit {
  readonly tonoEstado = tonoEstado;
  readonly textoEstado = textoEstado;
  private readonly service = inject(PedidosService);
  readonly session = inject(SessionService);
  private readonly dialog = inject(MatDialog);
  readonly pestana = signal(0);
  readonly cargandoDetalle = signal<string | null>(null);
  readonly borradores = computed(() => this.pedidos().filter((p) => p.estado === 'BORRADOR'));
  readonly confirmados = computed(() => this.pedidos().filter((p) => p.estado === 'CONFIRMADO'));

  readonly clientes = signal<ClientePedido[]>([]);
  readonly productos = signal<ProductoDisponible[]>([]);
  readonly pedidos = signal<PedidoVenta[]>([]);
  readonly seleccionado = signal<PedidoVenta | null>(null);
  readonly carrito = signal<LineaCarrito[]>([]);
  readonly buscando = signal('');
  readonly filtroProducto = signal('todos');
  readonly filtroBodega = signal('todas');
  readonly filtroDisponibilidad = signal('todos');
  readonly buscandoCliente = signal('');
  readonly cambiosPendientes = signal(false);
  readonly cargando = signal(false);
  readonly guardando = signal(false);

  clienteId = '';
  observaciones = '';

  readonly fechaHoy = new Date();
  readonly bodegas = computed(() => {
    const valores = this.productos().flatMap((p) =>
      p.lotes.map((l) => ({ id: l.bodegaId, nombre: l.bodega })),
    );
    return [...new Map(valores.map((b) => [b.id, b])).values()];
  });
  readonly clientesFiltrados = computed(() => {
    const q = this.buscandoCliente().trim().toLowerCase();
    return this.clientes().filter((c) =>
      `${c.tipoDocumento} ${c.numeroDocumento} ${c.razonSocial || ''} ${c.nombreComercial || ''}`
        .toLowerCase()
        .includes(q),
    );
  });
  readonly productosFiltrados = computed(() => {
    const q = this.buscando().trim().toLowerCase();
    return this.productos().filter((p) => {
      const coincideTexto = `${p.codigo} ${p.nombre}`.toLowerCase().includes(q);
      const coincideProducto = this.filtroProducto() === 'todos' || p.id === this.filtroProducto();
      const coincideBodega =
        this.filtroBodega() === 'todas' || p.lotes.some((l) => l.bodegaId === this.filtroBodega());
      const coincideDisponibilidad =
        this.filtroDisponibilidad() === 'todos' ||
        (this.filtroDisponibilidad() === 'con' && p.stockDisponible > 0) ||
        (this.filtroDisponibilidad() === 'sin' && p.stockDisponible <= 0);
      return coincideTexto && coincideProducto && coincideBodega && coincideDisponibilidad;
    });
  });
  readonly unidadesSolicitadas = computed(() =>
    this.carrito().reduce((total, linea) => total + (Number(linea.cantidad) || 0), 0),
  );
  readonly productosConFaltante = computed(
    () => this.carrito().filter((linea) => this.estadoStock(linea) === 'CRÍTICO').length,
  );

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    forkJoin({
      clientes: this.service.clientes(),
      productos: this.service.productos(),
      pedidos: this.service.listar(),
    }).subscribe({
      next: ({ clientes, productos, pedidos }) => {
        this.clientes.set(clientes.data);
        this.productos.set(productos.data);
        this.pedidos.set(pedidos.data);
        const actual = this.seleccionado();
        if (actual) this.seleccionado.set(pedidos.data.find((p) => p.id === actual.id) || actual);
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.mostrarError(error, 'No se pudieron cargar los pedidos');
      },
    });
  }

  actualizarStock(): void {
    this.service.productos().subscribe({
      next: (response) => {
        this.productos.set(response.data);
        this.mostrarExito('Stock actualizado');
      },
      error: (error) => this.mostrarError(error, 'No se pudo actualizar el stock'),
    });
  }

  nombreCliente(cliente: ClientePedido): string {
    return cliente.razonSocial || cliente.nombreComercial || cliente.numeroDocumento;
  }

  producto(id: string): ProductoDisponible | undefined {
    return this.productos().find((p) => p.id === id);
  }

  productoCarrito(linea: LineaCarrito): ProductoDisponible | undefined {
    const producto = this.producto(linea.productoId);
    if (producto) return producto;
    const detalle = this.seleccionado()?.detalles.find((d) => d.productoId === linea.productoId);
    return detalle
      ? {
          ...detalle.producto,
          unidadMedidaId: detalle.unidadMedidaId,
          unidad: detalle.unidadMedida.simbolo,
          stockDisponible: 0,
          stockIndeterminado: true,
          lotes: [],
        }
      : undefined;
  }

  lotesVisibles(producto: ProductoDisponible) {
    return producto.lotes.filter(
      (l) => this.filtroBodega() === 'todas' || l.bodegaId === this.filtroBodega(),
    );
  }

  claveLote(lote: {
    bodegaId: string;
    lote: string | null;
    fechaVencimiento: string | null;
  }): string {
    return JSON.stringify([lote.bodegaId, lote.lote, lote.fechaVencimiento]);
  }

  claveLinea(linea: LineaCarrito): string {
    return JSON.stringify([linea.productoId, this.claveLote(linea)]);
  }

  loteActual(linea: LineaCarrito): LoteDisponible | undefined {
    return this.producto(linea.productoId)?.lotes.find(
      (lote) => this.claveLote(lote) === this.claveLote(linea),
    );
  }

  disponible(linea: LineaCarrito): number {
    return this.loteActual(linea)?.disponible || 0;
  }

  nuevo(): void {
    this.pestana.set(0);
    this.buscandoCliente.set('');
    this.seleccionado.set(null);
    this.carrito.set([]);
    this.clienteId = '';
    this.observaciones = '';
    this.cambiosPendientes.set(false);
  }

  abrir(pedido: PedidoVenta): void {
    this.seleccionado.set(pedido);
    this.carrito.set(
      pedido.detalles.flatMap((d) =>
        d.seleccionLotes?.length
          ? d.seleccionLotes.map((lote) => ({
              ...lote,
              productoId: d.productoId,
              cantidad: Number(lote.cantidad),
            }))
          : [
              {
                productoId: d.productoId,
                cantidad: Number(d.cantidad),
                bodegaId: '',
                lote: null,
                fechaVencimiento: null,
              },
            ],
      ),
    );
    this.clienteId = pedido.clienteId;
    this.observaciones = pedido.observaciones || '';
    this.cambiosPendientes.set(false);
  }

  verDetalle(pedido: PedidoVenta): void {
    if (this.cargandoDetalle()) return;
    this.cargandoDetalle.set(pedido.id);
    this.service.obtener(pedido.id).subscribe({
      next: (response) => {
        this.cargandoDetalle.set(null);
        this.dialog
          .open(PedidoDetalleDialogComponent, {
            data: response.data,
            width: '1100px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            autoFocus: 'first-heading',
          })
          .afterClosed()
          .subscribe((accion) => {
            if (accion === 'cancelar') void this.cancelar(response.data);
          });
      },
      error: (error) => {
        this.cargandoDetalle.set(null);
        this.mostrarError(error, 'No se pudo consultar el detalle del pedido');
      },
    });
  }

  editable(): boolean {
    return !this.seleccionado() || this.seleccionado()?.estado === 'BORRADOR';
  }

  agregar(producto: ProductoDisponible, lote: LoteDisponible): void {
    if (
      !this.editable() ||
      this.guardando() ||
      producto.stockIndeterminado ||
      lote.disponible < 0.001
    )
      return;
    if (this.estaEnCarrito(producto.id, lote)) return;
    this.carrito.update((lineas) => [
      ...lineas,
      {
        productoId: producto.id,
        bodegaId: lote.bodegaId,
        bodega: lote.bodega,
        lote: lote.lote,
        fechaVencimiento: lote.fechaVencimiento,
        cantidad: Math.min(1, Math.floor(lote.disponible * 1000) / 1000),
      },
    ]);
    this.cambiosPendientes.set(true);
  }

  estaEnCarrito(productoId: string, lote: LoteDisponible): boolean {
    return this.carrito().some(
      (linea) => linea.productoId === productoId && this.claveLote(linea) === this.claveLote(lote),
    );
  }

  quitar(elegida: LineaCarrito): void {
    this.carrito.update((lineas) =>
      lineas.filter((linea) => this.claveLinea(linea) !== this.claveLinea(elegida)),
    );
    this.cambiosPendientes.set(true);
  }

  cambiarCantidad(elegida: LineaCarrito, event: Event): void {
    const cantidad = Number((event.target as HTMLInputElement).value);
    this.carrito.update((lineas) =>
      lineas.map((linea) =>
        this.claveLinea(linea) === this.claveLinea(elegida) ? { ...linea, cantidad } : linea,
      ),
    );
    this.cambiosPendientes.set(true);
  }

  estadoStock(linea: LineaCarrito): 'OK' | 'ADVERTENCIA' | 'CRÍTICO' {
    if (
      !this.loteActual(linea) ||
      this.producto(linea.productoId)?.stockIndeterminado ||
      !Number.isFinite(linea.cantidad) ||
      linea.cantidad <= 0 ||
      !/^\d{1,12}(\.\d{1,3})?$/.test(String(linea.cantidad)) ||
      linea.cantidad > this.disponible(linea)
    )
      return 'CRÍTICO';
    return linea.cantidad === this.disponible(linea) ? 'ADVERTENCIA' : 'OK';
  }

  guardar(): void {
    if (!this.editable() || this.guardando()) return;
    if (!this.clienteId || !this.clientes().some((c) => c.id === this.clienteId)) {
      this.mostrarAdvertencia('Cliente requerido', 'Seleccione un cliente activo del listado.');
      return;
    }
    if (
      this.carrito().some(
        (l) =>
          !Number.isFinite(l.cantidad) ||
          l.cantidad <= 0 ||
          !/^\d{1,12}(\.\d{1,3})?$/.test(String(l.cantidad)),
      )
    ) {
      this.mostrarAdvertencia(
        'Revise las cantidades',
        'Cada cantidad debe ser mayor que cero y tener máximo tres decimales.',
      );
      return;
    }
    if (this.productosConFaltante()) {
      this.mostrarAdvertencia(
        'Revise los lotes',
        'Cada línea debe tener un lote y bodega elegidos, con cantidad disponible suficiente.',
      );
      return;
    }
    this.guardando.set(true);
    const actual = this.seleccionado();
    const solicitud = actual
      ? this.service.actualizar(actual.id, this.clienteId, this.observaciones, this.carrito())
      : this.service.crear(this.clienteId, this.observaciones, this.carrito());
    solicitud.subscribe({
      next: (response) => {
        this.guardando.set(false);
        this.abrir(response.data);
        this.mostrarExito(`Pedido ${response.data.numero} guardado como borrador`);
        this.cargar();
      },
      error: (error) => {
        this.guardando.set(false);
        this.mostrarError(error, 'No se pudo guardar el pedido');
      },
    });
  }

  async confirmar(): Promise<void> {
    const pedido = this.seleccionado();
    if (
      !pedido ||
      pedido.estado !== 'BORRADOR' ||
      this.cambiosPendientes() ||
      !this.carrito().length ||
      this.productosConFaltante() ||
      !this.session.hasPermission('ventas.pedidos.confirmar') ||
      this.guardando()
    )
      return;

    const confirmacion = await Swal.fire({
      title: `¿Confirmar ${pedido.numero}?`,
      text: 'Se descontarán las cantidades del inventario y se guardarán los lotes y bodegas de salida. Se despacharán exclusivamente los lotes y bodegas que seleccionaste.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Confirmar y despachar',
      cancelButtonText: 'Volver',
      confirmButtonColor: '#2f7075',
    });
    if (!confirmacion.isConfirmed) return;

    this.guardando.set(true);
    this.service.confirmar(pedido.id).subscribe({
      next: (response) => {
        this.guardando.set(false);
        this.nuevo();
        this.pestana.set(1);
        this.mostrarExito(`Pedido ${response.data.numero} confirmado`);
        this.cargar();
      },
      error: (error) => {
        this.guardando.set(false);
        this.mostrarError(
          error,
          'No se pudo confirmar el pedido',
          'Actualiza el stock y revisa las cantidades antes de volver a intentar.',
        );
      },
    });
  }

  async cancelar(pedido: PedidoVenta | null = this.seleccionado()): Promise<void> {
    if (
      !pedido ||
      pedido.estado === 'CANCELADO' ||
      !this.session.hasPermission('ventas.pedidos.cancelar') ||
      this.guardando()
    )
      return;

    const confirmacion = await Swal.fire({
      title: `Cancelar ${pedido.numero}`,
      text: 'El pedido quedará cancelado y no podrá editarse ni confirmarse.',
      icon: 'warning',
      input: 'textarea',
      inputLabel: 'Motivo de cancelación',
      inputPlaceholder: 'Explique por qué se cancela el pedido',
      inputAttributes: { maxlength: '2000' },
      showCancelButton: true,
      confirmButtonText: 'Confirmar cancelación',
      cancelButtonText: 'Volver',
      confirmButtonColor: '#2f7075',
      inputValidator: (valor) =>
        !valor?.trim() ? 'El motivo de cancelación es obligatorio.' : undefined,
    });
    if (!confirmacion.isConfirmed) return;

    this.guardando.set(true);
    this.service.cancelar(pedido.id, String(confirmacion.value).trim()).subscribe({
      next: (response) => {
        this.guardando.set(false);
        if (this.seleccionado()?.id === response.data.id) this.nuevo();
        this.mostrarExito(`Pedido ${response.data.numero} cancelado`);
        this.cargar();
      },
      error: (error) => {
        this.guardando.set(false);
        this.mostrarError(error, 'No se pudo cancelar el pedido');
      },
    });
  }

  private mostrarExito(titulo: string): void {
    void Swal.fire({
      title: titulo,
      icon: 'success',
      timer: 1800,
      showConfirmButton: false,
    });
  }

  private mostrarAdvertencia(titulo: string, texto: string): void {
    void Swal.fire({
      title: titulo,
      text: texto,
      icon: 'warning',
      confirmButtonColor: '#2f7075',
    });
  }

  private mostrarError(error: unknown, titulo: string, indicacion?: string): void {
    const respuesta = error as {
      status?: number;
      error?: { message?: string; errors?: Array<{ msg?: string }> };
    };
    const detalles = respuesta?.error?.errors
      ?.map((item) => item.msg)
      .filter(Boolean)
      .join('\n');
    void Swal.fire({
      title: titulo,
      text:
        [respuesta?.error?.message, detalles, indicacion].filter(Boolean).join('\n') ||
        'Inténtalo nuevamente.',
      icon: respuesta?.status === 409 || respuesta?.status === 422 ? 'warning' : 'error',
      confirmButtonColor: '#2f7075',
    });
  }
}
