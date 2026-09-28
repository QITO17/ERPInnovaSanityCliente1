import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import Swal from 'sweetalert2';
import { AppHeader } from '../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../layouts/components/app-footer/app-footer';
import { SessionService } from '../../../core/auth/session.service';
import { ClientePedido, LineaCarrito, PedidoVenta, ProductoDisponible } from './pedidos.model';
import { PedidosService } from './pedidos.service';

@Component({
  selector: 'app-pedidos-venta',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    AppHeader,
    AppFooter,
  ],
  templateUrl: './pedidos.component.html',
  styleUrl: './pedidos.component.scss',
})
export class PedidosVentaComponent implements OnInit {
  private readonly service = inject(PedidosService);
  readonly session = inject(SessionService);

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

  lotesVisibles(producto: ProductoDisponible) {
    return producto.lotes.filter(
      (l) => this.filtroBodega() === 'todas' || l.bodegaId === this.filtroBodega(),
    );
  }

  nuevo(): void {
    this.seleccionado.set(null);
    this.carrito.set([]);
    this.clienteId = '';
    this.observaciones = '';
    this.cambiosPendientes.set(false);
  }

  abrir(pedido: PedidoVenta): void {
    this.seleccionado.set(pedido);
    this.carrito.set(
      pedido.detalles.map((d) => ({
        productoId: d.productoId,
        cantidad: Number(d.cantidad),
      })),
    );
    this.clienteId = pedido.clienteId;
    this.observaciones = pedido.observaciones || '';
    this.cambiosPendientes.set(false);
  }

  abrirPorId(id: string | null): void {
    if (!id) {
      this.nuevo();
      return;
    }
    const pedido = this.pedidos().find((p) => p.id === id);
    if (pedido) this.abrir(pedido);
  }

  editable(): boolean {
    return !this.seleccionado() || this.seleccionado()?.estado === 'BORRADOR';
  }

  agregar(producto: ProductoDisponible): void {
    if (!this.editable()) return;
    if (this.carrito().some((linea) => linea.productoId === producto.id)) return;
    this.carrito.update((lineas) => [...lineas, { productoId: producto.id, cantidad: 1 }]);
    this.cambiosPendientes.set(true);
  }

  estaEnCarrito(id: string): boolean {
    return this.carrito().some((linea) => linea.productoId === id);
  }

  quitar(id: string): void {
    this.carrito.update((lineas) => lineas.filter((linea) => linea.productoId !== id));
    this.cambiosPendientes.set(true);
  }

  cambiarCantidad(id: string, event: Event): void {
    const cantidad = Number((event.target as HTMLInputElement).value);
    this.carrito.update((lineas) =>
      lineas.map((linea) => (linea.productoId === id ? { ...linea, cantidad } : linea)),
    );
    this.cambiosPendientes.set(true);
  }

  estadoStock(linea: LineaCarrito): 'OK' | 'ADVERTENCIA' | 'CRÍTICO' {
    const producto = this.producto(linea.productoId);
    if (
      !producto ||
      producto.stockIndeterminado ||
      !Number.isFinite(linea.cantidad) ||
      linea.cantidad > producto.stockDisponible
    )
      return 'CRÍTICO';
    if (linea.cantidad === producto.stockDisponible || producto.lotes.length > 1) {
      return 'ADVERTENCIA';
    }
    return 'OK';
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
          Math.round(l.cantidad * 1000) !== l.cantidad * 1000,
      )
    ) {
      this.mostrarAdvertencia(
        'Revise las cantidades',
        'Cada cantidad debe ser mayor que cero y tener máximo tres decimales.',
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
      text: 'El pedido quedará confirmado. Esta acción no reserva stock ni genera movimientos de inventario.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, confirmar pedido',
      cancelButtonText: 'Volver',
      confirmButtonColor: '#c53633',
    });
    if (!confirmacion.isConfirmed) return;

    this.guardando.set(true);
    this.service.confirmar(pedido.id).subscribe({
      next: (response) => {
        this.guardando.set(false);
        this.abrir(response.data);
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

  async cancelar(): Promise<void> {
    const pedido = this.seleccionado();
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
      confirmButtonColor: '#c53633',
      inputValidator: (valor) =>
        !valor?.trim() ? 'El motivo de cancelación es obligatorio.' : undefined,
    });
    if (!confirmacion.isConfirmed) return;

    this.guardando.set(true);
    this.service.cancelar(pedido.id, String(confirmacion.value).trim()).subscribe({
      next: (response) => {
        this.guardando.set(false);
        this.abrir(response.data);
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
      confirmButtonColor: '#c53633',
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
      confirmButtonColor: '#c53633',
    });
  }
}
