import { MatTabsModule } from '@angular/material/tabs';
import { tonoEstado, textoEstado } from '../../shared/estado';
import { MatDialog } from '@angular/material/dialog';
import { ProductoOperacionDialog, LineaCapturada } from './producto-operacion.dialog';
import { ConfiguracionStockDialog } from './configuracion-stock.dialog';
import { BloqueoLoteDialog } from './bloqueo-lote.dialog';
import { mil, decimal, tipoDcto, cantidadSinCeros, cantidadFisica } from './inventario.utils';
import { CommonModule } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatAutocompleteModule, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { finalize, forkJoin, Observable, Subscription } from 'rxjs';
import { AppHeader } from '../../layouts/components/app-header/app-header';
import { AppFooter } from '../../layouts/components/app-footer/app-footer';
import { SessionService } from '../../core/auth/session.service';
import { ApiResponse } from '../../core/interfaces/api-response.interface';
import {
  Catalogos,
  Conteo,
  Existencia,
  InformeTipo,
  InventarioService,
  Kardex,
  Pagina,
  Traslado,
  Vista,
  mensajeError,
  mensajeErrorExportacion,
  Movimiento,
  EstadoStock,
  ResumenAlertasStock,
} from './inventario.service';

const CANTIDAD = /^\d{1,12}(\.\d{1,3})?$/;
const CANTIDAD_POSITIVA =
  /^(?:0\.\d{0,2}[1-9]|0\.\d{0,1}[1-9]\d?|0\.[1-9]\d{0,2}|[1-9]\d{0,11}(?:\.\d{1,3})?)$/;
@Component({
  standalone: true,
  imports: [MatTabsModule,
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatAutocompleteModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatPaginatorModule,
    AppHeader,
    AppFooter,
  ],
  templateUrl: './inventario.html',
  styleUrl: './inventario.scss',
})
export class Inventario {
  readonly tonoEstado = tonoEstado;
  readonly textoEstado = textoEstado;
  private service = inject(InventarioService);
  private dialog = inject(MatDialog);
  readonly editorConteo = signal(false);
  readonly editorTraslado = signal(false);
  readonly tipoDcto = tipoDcto;
  readonly cantidadSinCeros = cantidadSinCeros;
  readonly cantidadFisica = cantidadFisica;
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly injector = inject(Injector);
  private readonly formularioConteo = viewChild<ElementRef<HTMLElement>>('formularioConteo');
  puedeGuardarConteo() {
    return ['Inventario.Ver', 'Inventario.Contar', 'Inventario.Ajustar'].every((permiso) =>
      this.session.hasPermission(permiso),
    );
  }
  motivoBloqueoConteo(): string | null {
    if (!this.puedeGuardarConteo())
      return 'Tu usuario necesita los permisos de ver inventario, contar y ajustar para guardar el conteo.';
    if (this.conteoForm.disabled) return 'Este conteo está disponible solo para consulta.';
    if (this.stockConflict())
      return 'El inventario cambió. Actualiza las existencias y revisa las diferencias; las cantidades contadas se conservarán.';
    if (!this.conteoForm.controls.bodegaId.value) return 'Selecciona la bodega del conteo.';
    const nota = this.conteoForm.controls.nota;
    if (nota.hasError('required') || nota.hasError('pattern'))
      return 'Completa la nota para habilitar Guardar. Para un ajuste inicial puedes escribir: Inventario inicial.';
    if (nota.hasError('maxlength')) return 'La nota debe tener máximo 2000 caracteres.';
    if (!this.detallesConteo.length) return 'Agrega al menos un producto al conteo.';
    const indice = this.detallesConteo.controls.findIndex((linea) => linea.invalid);
    if (indice !== -1) {
      const linea = this.detallesConteo.at(indice);
      return linea.get('productoId')?.invalid
        ? `Selecciona el producto de la fila ${indice + 1}.`
        : `Revisa la cantidad contada de la fila ${indice + 1}: usa cero o un número positivo, con máximo 12 enteros y 3 decimales separados por punto.`;
    }
    return this.conteoForm.invalid ? 'Revisa los campos obligatorios del conteo.' : null;
  }
  productoNombre(id: string) {
    const p = this.catalogos().productos.find((p) => p.id === id);
    return p ? `${p.codigo ?? ''} · ${p.nombre}` : id;
  }
  abrirCaptura(tipo: 'conteos' | 'traslados', productoId?: string, indice?: number) {
    if (
      !this.session.hasPermission(tipo === 'conteos' ? 'Inventario.Contar' : 'Inventario.Trasladar')
    )
      return;
    const form = tipo === 'conteos' ? this.conteoForm : this.trasladoForm;
    const bodegaId = form.controls.bodegaId.value;
    if (!bodegaId || this.saving() || this.processing() || form.disabled) return;
    const detalle = indice !== undefined ? this.detallesConteo.at(indice)?.getRawValue() : null;
    if (indice !== undefined && !detalle) return;
    const producto = this.catalogos().productos.find((p) => p.id === detalle?.productoId);
    this.dialog.open(ProductoOperacionDialog, {
      width: '760px',
      maxWidth: '95vw',
      maxHeight: '90vh',
      data: {
        tipo,
        bodegaId,
        bodegaNombre: this.bodegaNombre({ bodegaId }),
        catalogos: this.catalogos(),
        productoId,
        linea: detalle
          ? {
              productoId: detalle.productoId,
              lote: detalle.lote,
              fechaVencimiento: detalle.fechaVencimiento,
              fechaVencimientoOriginal: detalle.fechaVencimiento,
              unidadMedidaId: producto?.unidadMedidaId ?? '',
              unidad: detalle.unidad,
              cantidad: String(detalle.cantidadContada ?? ''),
              disponible: detalle.cantidadSistema,
              bodegaDestinoId: '',
            }
          : undefined,
        agregar: (l: LineaCapturada) => this.capturar(tipo, l, indice),
      },
    });
  }
  editarConteo(indice: number) {
    this.abrirCaptura('conteos', undefined, indice);
  }
  private validarReglasConteo(linea: {
    productoId: string;
    lote?: string | null;
    fechaVencimiento?: string | null;
  }): string | null {
    const producto = this.catalogos().productos.find(
      (p) => p.id === linea.productoId && p.estado !== false,
    );
    if (!producto) return 'Selecciona un producto activo del catálogo.';
    const categoria = this.catalogos().categorias.find(
      (c) => c.id === producto.categoriaProductoId,
    );
    if ((categoria?.requiereLote ?? producto.requiereLote) && !linea.lote?.trim())
      return `El producto ${producto.nombre} requiere lote.`;
    if (
      (categoria?.requiereFechaVencimiento ?? producto.requiereFechaVencimiento) &&
      !linea.fechaVencimiento
    )
      return `El producto ${producto.nombre} requiere fecha de vencimiento.`;
    return null;
  }
  capturar(tipo: 'conteos' | 'traslados', l: LineaCapturada, indice?: number): string | null {
    const arr = tipo === 'conteos' ? this.detallesConteo : this.detallesTraslado;
    const form = tipo === 'conteos' ? this.conteoForm : this.trasladoForm;
    if (this.saving() || this.processing() || form.disabled)
      return 'Espera a que termine la operación actual.';
    if (indice !== undefined && !arr.at(indice))
      return 'La línea que quieres editar ya no está disponible.';
    if (indice === undefined && arr.length >= 500) return 'Máximo 500 productos.';
    l = { ...l, lote: l.lote?.trim() || null };
    if (tipo === 'conteos') {
      const regla = this.validarReglasConteo(l);
      if (regla) return regla;
      if (mil(l.cantidad) === null || mil(l.cantidad)! < 0n)
        return 'La cantidad contada debe ser cero o positiva, con máximo tres decimales.';
    }
    const ds = arr.getRawValue() as any[];
    if (
      !this.catalogos().productos.some(
        (p) => p.id === l.productoId && p.estado !== false && p.unidadMedidaId === l.unidadMedidaId,
      )
    )
      return 'Seleccione una existencia en la unidad del producto activo.';
    if (
      ds.some(
        (d, i) =>
          i !== indice &&
          d.productoId === l.productoId &&
          (d.lote || null) === (l.lote || null) &&
          (d.fechaVencimiento || null) === (l.fechaVencimiento || null) &&
          (tipo === 'conteos' || d.bodegaDestinoId === l.bodegaDestinoId),
      )
    )
      return 'Esta combinación ya está en la tabla.';
    if (tipo === 'traslados') {
      const cantidad = mil(l.cantidad),
        disponible = mil(l.disponible);
      const total =
        ds
          .filter(
            (d) =>
              d.productoId === l.productoId &&
              (d.lote || null) === (l.lote || null) &&
              (d.fechaVencimiento || null) === (l.fechaVencimiento || null),
          )
          .reduce((a, d) => a + (mil(d.cantidad) ?? 0n), 0n) + (cantidad ?? 0n);
      if (cantidad === null || cantidad <= 0n) return 'La cantidad debe ser positiva.';
      if (disponible === null) return 'El disponible está pendiente de clasificación.';
      if (total > disponible)
        return 'El total solicitado a todos los destinos excede el disponible.';
      arr.push(
        this.fb.group({
          productoId: l.productoId,
          lote: l.lote,
          fechaVencimiento: l.fechaVencimiento,
          unidad: l.unidad,
          cantidad: l.cantidad,
          fechaVencimientoOriginal: l.fechaVencimientoOriginal,
          disponible: l.disponible,
          bodegaDestinoId: l.bodegaDestinoId,
        }),
      );
    } else {
      const grupo = this.fb.group({
        productoId: l.productoId,
        lote: l.lote,
        fechaVencimiento: l.fechaVencimiento,
        unidad: l.unidad,
        cantidadContada: [
          cantidadSinCeros(l.cantidad),
          [Validators.required, Validators.pattern(CANTIDAD)],
        ],
        cantidadSistema: l.disponible,
      });
      if (indice === undefined) arr.push(grupo);
      else arr.setControl(indice, grupo);
    }
    form.markAsDirty();
    arr.updateValueAndValidity({ emitEvent: true });
    form.updateValueAndValidity({ emitEvent: true });
    this.changeDetector.markForCheck();
    return null;
  }
  cambiarBodega(tipo: 'conteos' | 'traslados') {
    const form = tipo === 'conteos' ? this.conteoForm : this.trasladoForm;
    const detalles = tipo === 'conteos' ? this.detallesConteo : this.detallesTraslado;
    detalles.clear();
    form.markAsDirty();
    form.updateValueAndValidity({ emitEvent: true });
  }

  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);
  readonly session = inject(SessionService);
  private trasladoPendiente: { firma: string; idempotencia: string } | null = null;
  private conteoPendiente: {
    firma: string;
    conteoId: string;
    body: Record<string, unknown>;
  } | null = null;
  private consulta?: Subscription;
  private consultaVersion = 0;
  readonly vista = signal<Vista>('existencias');
  readonly catalogos = signal<Catalogos>({
    productos: [],
    bodegas: [],
    categorias: [],
    unidades: [],
    capacidades: { filtroTipoProducto: false },
  });
  readonly datos = signal<Pagina<any> | Kardex | null>(null);
  readonly seleccionado = signal<Conteo | Traslado | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly processing = signal(false);
  readonly stockConflict = signal(false);
  readonly movimientoSeleccionado = signal<Movimiento | null>(null);
  readonly error = signal('');
  readonly exito = signal('');
  readonly pagina = signal(1);
  readonly limite = signal(50);
  readonly informeTipo = signal<InformeTipo>('control-estadistico');
  private hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
  readonly filtros = this.fb.nonNullable.group({
    bodegaId: [''],
    productoId: [''],
    categoriaProductoId: [''],
    tipoProducto: [''],
    codigo: [''],
    estado: [''],
    estadoStock: [''],
    estadoLote: [''],
    soloConSaldo: [true],
    fechaDesde: [this.hoy.slice(0, 8) + '01'],
    fechaHasta: [this.hoy],
  });
  readonly busquedaProductoExistencias = this.fb.nonNullable.control('');

  readonly mostrarProductoAutocomplete = (productoId: string): string => {
    if (!productoId) return '';
    const producto = this.catalogos().productos.find((item) => item.id === productoId);
    return producto ? `${producto.codigo ?? ''} · ${producto.nombre}` : productoId;
  };

  productosFiltradosExistencias() {
    const productos = this.catalogos().productos;
    const valor = this.busquedaProductoExistencias.value.trim();
    if (!valor || productos.some((producto) => producto.id === valor)) return productos;

    const termino = valor.toLocaleLowerCase();
    return productos.filter((producto) =>
      `${producto.codigo ?? ''} ${producto.nombre}`.toLocaleLowerCase().includes(termino),
    );
  }

  abrirProductos(trigger: MatAutocompleteTrigger): void {
    trigger.openPanel();
  }

  escribirProductoExistencias(): void {
    this.filtros.controls.productoId.setValue('');
  }

  seleccionarProductoExistencias(productoId: string): void {
    this.filtros.controls.productoId.setValue(productoId);
  }
  readonly conteoForm = this.fb.group({
    id: [''],
    bodegaId: ['', Validators.required],
    nota: [
      '',
      [Validators.required, Validators.maxLength(2000), Validators.pattern(/[\s\S]*\S[\s\S]*/)],
    ],
    detalles: this.fb.array([]),
  });
  readonly trasladoForm = this.fb.group({
    bodegaId: ['', Validators.required],
    nota: [
      '',
      [Validators.required, Validators.maxLength(2000), Validators.pattern(/[\s\S]*\S[\s\S]*/)],
    ],
    detalles: this.fb.array([]),
  });
  get detallesConteo() {
    return this.conteoForm.controls.detalles as FormArray;
  }
  get detallesTraslado() {
    return this.trasladoForm.controls.detalles as FormArray;
  }
  ngOnInit() {
    // El diálogo de captura modifica estos formularios desde otra vista.
    this.conteoForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.changeDetector.markForCheck());
    this.trasladoForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.changeDetector.markForCheck());
    this.service
      .catalogos()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => this.catalogos.set(r.data),
        error: async (e) => this.error.set(await mensajeError(e)),
      });
    this.consultar();
  }
  activas<T extends { estado?: boolean }>(items: T[]) {
    return items.filter((x) => x.estado !== false);
  }
  cambiarVista(v: Vista) {
    this.consulta?.unsubscribe();
    this.consultaVersion++;
    this.vista.set(v);
    this.pagina.set(1);
    this.datos.set(null);
    this.seleccionado.set(null);
    this.exito.set('');
    if (v !== 'kardex' || this.filtros.controls.productoId.value) this.consultar();
  }
  filtrosActuales() {
    const f = this.filtros.getRawValue();
    if (this.vista() === 'existencias')
      return {
        bodegaId: f.bodegaId,
        productoId: f.productoId,
        categoriaProductoId: f.categoriaProductoId,
        tipoProducto: f.tipoProducto,
        codigo: f.codigo,
        estadoStock: f.estadoStock,
        estadoLote: f.estadoLote,
        soloConSaldo: f.soloConSaldo || undefined,
      };
    if (this.vista() === 'conteos') return { bodegaId: f.bodegaId, estado: f.estado };
    if (this.vista() === 'traslados') return { bodegaId: f.bodegaId };
    return {
      bodegaId: f.bodegaId,
      productoId: f.productoId,
      categoriaProductoId: f.categoriaProductoId,
      tipoProducto: this.vista() === 'informes' ? f.tipoProducto : undefined,
      codigo: f.codigo,
      fechaDesde: f.fechaDesde,
      fechaHasta: f.fechaHasta,
    };
  }
  fechasValidas() {
    const f = this.filtros.getRawValue();
    return (
      /^\d{4}-\d{2}-\d{2}$/.test(f.fechaDesde) &&
      /^\d{4}-\d{2}-\d{2}$/.test(f.fechaHasta) &&
      f.fechaDesde <= f.fechaHasta
    );
  }
  resumenAlertas(): ResumenAlertasStock | null {
    if (this.vista() !== 'existencias') return null;
    const metadata = this.datos()?.metadata as { resumenAlertas?: ResumenAlertasStock } | undefined;
    return metadata?.resumenAlertas ?? null;
  }
  etiquetaEstadoStock(estado: EstadoStock) {
    const etiquetas: Record<EstadoStock, string> = {
      AGOTADO: 'Agotado',
      CRITICO: 'Crítico',
      BAJO: 'Bajo',
      NORMAL: 'Normal',
      SIN_CONFIGURAR: 'Sin configurar',
      INDETERMINADO: 'Indeterminado',
    };
    return etiquetas[estado] ?? estado;
  }
  private claveFamilia(row: Existencia): string {
    return (
      row.familiaMpCarnicaId ||
      row.familiaMpCarnica?.id ||
      row.codigo?.trim().toLocaleUpperCase() ||
      row.productoId
    );
  }
  private existenciasMismaFamilia(row: Existencia): Existencia[] {
    const pagina = this.datos() as Pagina<Existencia> | null;
    if (!pagina?.filas || this.vista() !== 'existencias') return [row];
    const clave = this.claveFamilia(row);
    return pagina.filas.filter(
      (item) => this.claveFamilia(item) === clave && item.unidadMedidaId === row.unidadMedidaId,
    );
  }
  disponibleFamilia(row: Existencia): string | null {
    if (row.inventarioDisponibleFamilia !== undefined) return row.inventarioDisponibleFamilia;
    const cantidades = this.existenciasMismaFamilia(row).map((item) =>
      mil(item.inventarioDisponible),
    );
    if (cantidades.some((cantidad) => cantidad === null)) return null;
    return decimal(cantidades.reduce<bigint>((total, cantidad) => total + (cantidad ?? 0n), 0n));
  }
  estadoFamilia(row: Existencia): EstadoStock {
    if (row.estadoStockFamilia) return row.estadoStockFamilia;
    const familia = this.existenciasMismaFamilia(row);
    const disponible = mil(this.disponibleFamilia(row));
    if (disponible === null || familia.some((item) => item.movimientosSinSentido > 0)) {
      return 'INDETERMINADO';
    }
    const configuradas = familia.filter(
      (item) => item.stockMinimo !== null && item.puntoReorden !== null,
    );
    if (configuradas.length === 0) return 'SIN_CONFIGURAR';
    const minimo = configuradas.reduce((mayor, item) => {
      const valor = mil(item.stockMinimo) ?? 0n;
      return valor > mayor ? valor : mayor;
    }, 0n);
    const reorden = configuradas.reduce((mayor, item) => {
      const valor = mil(item.puntoReorden) ?? 0n;
      return valor > mayor ? valor : mayor;
    }, 0n);
    if (disponible <= 0n) return 'AGOTADO';
    if (disponible <= minimo) return 'CRITICO';
    if (disponible <= reorden) return 'BAJO';
    return 'NORMAL';
  }
  nombreFamilia(row: Existencia): string {
    return row.familiaMpCarnica?.nombre || row.nombre;
  }
  configurarStock(row: Existencia) {
    this.dialog
      .open(ConfiguracionStockDialog, { width: '600px', maxWidth: '95vw', data: row })
      .afterClosed()
      .subscribe((guardado) => {
        if (guardado) {
          this.exito.set('Configuración de stock actualizada.');
          this.consultar();
        }
      });
  }
  gestionarBloqueo(row: Existencia) {
    this.dialog
      .open(BloqueoLoteDialog, { width: '780px', maxWidth: '95vw', data: row })
      .afterClosed()
      .subscribe((resultado) => {
        if (!resultado?.actualizado) return;
        this.exito.set(`Lote ${resultado.accion} correctamente.`);
        this.consultar();
      });
  }
  loteCongelado(row: Existencia) {
    return row.estadoLote === 'CONGELADO' || row.bloqueoActivo?.estado === 'CONGELADO';
  }
  consultar() {
    this.consulta?.unsubscribe();
    const version = ++this.consultaVersion;
    if (this.vista() === 'kardex' && !this.filtros.controls.productoId.value) {
      this.error.set('Seleccione un producto para consultar el kardex.');
      return;
    }
    if ((this.vista() === 'kardex' || this.vista() === 'informes') && !this.fechasValidas()) {
      this.error.set('Indique un rango de fechas válido.');
      return;
    }
    this.error.set('');
    this.loading.set(true);
    const f = this.filtrosActuales();
    const req: Observable<ApiResponse<any>> =
      this.vista() === 'existencias'
        ? this.service.existencias(f, this.pagina(), this.limite())
        : this.vista() === 'conteos'
          ? this.service.conteos(f, this.pagina(), this.limite())
          : this.vista() === 'traslados'
            ? this.service.traslados(f, this.pagina(), this.limite())
            : this.vista() === 'kardex'
              ? this.service.kardex(f, this.pagina(), this.limite())
              : this.service.informe(this.informeTipo(), f, this.pagina(), this.limite());
    this.consulta = req
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          if (version === this.consultaVersion) this.loading.set(false);
        }),
      )
      .subscribe({
        next: (r) => {
          if (version === this.consultaVersion) this.datos.set(r.data);
        },
        error: async (e) => {
          if (version === this.consultaVersion) this.error.set(await mensajeError(e));
        },
      });
  }
  paginar(e: PageEvent) {
    this.pagina.set(e.pageIndex + 1);
    this.limite.set(e.pageSize);
    this.consultar();
  }
  precargar(row: Existencia, v: 'conteos' | 'kardex') {
    this.filtros.patchValue({ productoId: row.productoId, bodegaId: row.bodegaId });
    this.cambiarVista(v);
    if (v === 'conteos') {
      this.nuevoConteo(false);
      this.conteoForm.patchValue({ bodegaId: row.bodegaId });
      this.abrirCaptura('conteos', row.productoId);
    }
  }
  nuevoConteo(desplazar = true) {
    if (this.saving() || this.processing()) return;
    this.seleccionado.set(null);
    this.editorConteo.set(true);
    this.conteoPendiente = null;
    this.exito.set('');
    this.stockConflict.set(false);
    this.conteoForm.enable();
    this.conteoForm.reset({ id: '', bodegaId: '', nota: '' });
    this.detallesConteo.clear();
    this.conteoForm.markAsPristine();
    if (desplazar) {
      afterNextRender(
        () => {
          const formulario = this.formularioConteo()?.nativeElement;
          formulario?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          formulario?.focus({ preventScroll: true });
        },
        { injector: this.injector },
      );
    }
  }
  agregarConteo(e?: Existencia) {
    if (this.detallesConteo.length >= 500) return;
    this.detallesConteo.push(
      this.fb.group({
        productoId: [e?.productoId ?? '', Validators.required],
        cantidadSistema: [e ? cantidadFisica(e) : null],
        unidad: [e?.unidad ?? this.unidadProducto(e?.productoId)],
        cantidadContada: ['', [Validators.required, Validators.pattern(CANTIDAD)]],
        lote: [e?.lote ?? null],
        fechaVencimiento: [e?.fechaVencimiento ?? null],
      }),
    );
  }
  unidadProducto(productoId?: string | null) {
    const producto = this.catalogos().productos.find((p) => p.id === productoId);
    return this.catalogos().unidades.find((u) => u.id === producto?.unidadMedidaId)?.nombre ?? '';
  }
  bodegaNombre(row: { bodegaId?: string; bodega?: unknown }) {
    if (typeof row.bodega === 'string') return row.bodega;
    const relacion = row.bodega as { nombre?: string } | undefined;
    return (
      relacion?.nombre ??
      this.catalogos().bodegas.find((b) => b.id === row.bodegaId)?.nombre ??
      'Bodega no disponible'
    );
  }
  ajusteLinea(i: number) {
    const v = this.detallesConteo.at(i).value as any;
    if (v.cantidadSistema === null || v.cantidadSistema === undefined || v.cantidadContada === '')
      return null;
    const contada = mil(v.cantidadContada),
      sistema = mil(v.cantidadSistema);
    return contada === null || sistema === null ? null : decimal(contada - sistema);
  }
  sentidoAjuste(valor: number | null) {
    return valor === null
      ? 'Pendiente'
      : valor > 0
        ? 'Generará entrada'
        : valor < 0
          ? 'Generará salida'
          : 'Sin movimiento';
  }
  actualizarSistema(i: number) {
    const linea = this.detallesConteo.at(i);
    const v: any = linea.value;
    const bodegaId = this.conteoForm.controls.bodegaId.value;
    linea.patchValue(
      { unidad: this.unidadProducto(v.productoId), cantidadSistema: null },
      { emitEvent: false },
    );
    if (!bodegaId || !v.productoId) return;
    this.service.existenciasCompletas(bodegaId, v.productoId).subscribe({
      next: (r) => {
        const fila = r.find(
          (x) =>
            (x.lote ?? null) === (v.lote || null) &&
            (x.fechaVencimiento ?? null) === (v.fechaVencimiento || null),
        );
        linea.patchValue(
          {
            cantidadSistema: fila ? cantidadFisica(fila) : '0',
            unidad: fila?.unidad ?? this.unidadProducto(v.productoId),
          },
          { emitEvent: false },
        );
      },
      error: async (e) => this.error.set(await mensajeError(e)),
    });
  }
  cargarFormularioConteo(c: Conteo) {
    this.editorConteo.set(true);
    this.detallesConteo.clear();
    this.conteoForm.patchValue({ id: c.id, bodegaId: c.bodegaId, nota: c.nota ?? '' });
    c.detalles.forEach((d) =>
      this.detallesConteo.push(
        this.fb.group({
          productoId: [d.productoId, Validators.required],
          cantidadSistema: [d.cantidadSistema],
          cantidadContada: [
            cantidadSinCeros(d.cantidadContada),
            [Validators.required, Validators.pattern(CANTIDAD)],
          ],
          unidad: [this.unidadProducto(d.productoId)],
          lote: [d.lote],
          fechaVencimiento: [d.fechaVencimiento],
        }),
      ),
    );
    if (c.estado === 'BORRADOR') this.conteoForm.enable();
    else this.conteoForm.disable();
    this.conteoForm.controls.bodegaId.disable();
    this.conteoForm.markAsPristine();
  }
  quitarConteo(i: number) {
    this.detallesConteo.removeAt(i);
    this.conteoForm.markAsDirty();
    this.conteoForm.updateValueAndValidity({ emitEvent: true });
  }
  claveConteo(d: any) {
    return [d.productoId, d.lote || '', d.fechaVencimiento || ''].join('|');
  }
  guardarConteo() {
    this.conteoForm.markAllAsTouched();
    if (this.detallesConteo.length > 500) {
      this.error.set('El conteo admite entre 1 y 500 líneas.');
      return;
    }
    if (
      this.conteoForm.disabled ||
      this.stockConflict() ||
      this.processing() ||
      !this.puedeGuardarConteo() ||
      this.conteoForm.invalid ||
      !this.detallesConteo.length ||
      this.saving()
    )
      return;
    const v = this.conteoForm.getRawValue();
    for (const d of v.detalles as any[]) {
      const regla = this.validarReglasConteo(d);
      if (regla) {
        this.error.set(regla);
        return;
      }
      if (mil(d.cantidadSistema) === null) {
        this.error.set(
          'Actualiza las existencias antes de guardar: hay saldos pendientes de clasificación.',
        );
        return;
      }
    }
    if (
      v.detalles.some(
        (d: any, i: number) =>
          v.detalles.findIndex((x: any) => this.claveConteo(x) === this.claveConteo(d)) !== i,
      )
    ) {
      this.error.set('Hay líneas repetidas para el mismo producto, lote y vencimiento.');
      return;
    }
    const contenido = {
      bodegaId: v.bodegaId,
      nota: v.nota!.trim(),
      detalles: v.detalles.map(({ cantidadSistema, unidad, ...d }: any) => ({
        ...d,
        ...(cantidadSistema === null || cantidadSistema === undefined || cantidadSistema === ''
          ? {}
          : { cantidadSistema }),
      })),
    };
    const conteoId = v.id ?? '';
    const firma = JSON.stringify({ conteoId, ...contenido });
    if (!this.conteoPendiente || this.conteoPendiente.firma !== firma) {
      this.conteoPendiente = {
        firma,
        conteoId,
        body: { idempotencia: crypto.randomUUID(), ...contenido },
      };
    }
    const pendiente = this.conteoPendiente;
    this.error.set('');
    this.exito.set('');
    this.saving.set(true);
    this.conteoForm.disable({ emitEvent: false });
    const req = pendiente.conteoId
      ? this.service.editarConteo(pendiente.conteoId, pendiente.body)
      : this.service.crearConteo(pendiente.body);
    req
      .pipe(
        finalize(() => {
          this.saving.set(false);
          this.conteoForm.enable({ emitEvent: false });
          if (pendiente.conteoId) this.conteoForm.controls.bodegaId.disable({ emitEvent: false });
        }),
      )
      .subscribe({
        next: (r) => {
          if (r.data.estado !== 'APLICADO') {
            this.error.set(r.message || 'El backend no confirmó que el conteo quedara aplicado.');
            return;
          }
          this.conteoPendiente = null;
          this.seleccionado.set(r.data);
          this.stockConflict.set(false);
          this.exito.set(r.message || 'Conteo guardado y aplicado correctamente.');
          this.conteoForm.reset({ id: '', bodegaId: '', nota: '' });
          this.detallesConteo.clear();
          this.editorConteo.set(false);
          this.consultar();
        },
        error: async (e) => {
          this.stockConflict.set(e.status === 409);
          const message = await mensajeError(e);
          if (e.status === 409) {
            this.conteoPendiente = null;
            this.error.set(
              `${message} Actualice las existencias y verifique el conteo antes de volver a guardar.`,
            );
          } else {
            this.error.set(message);
          }
        },
      });
  }
  nuevoTraslado() {
    if (this.saving() || this.processing()) return;
    this.editorTraslado.set(true);
    this.trasladoPendiente = null;
    this.seleccionado.set(null);
    this.trasladoForm.reset({ bodegaId: '', nota: '' });
    this.detallesTraslado.clear();
  }
  agregarTraslado() {
    if (this.detallesTraslado.length >= 500) return;
    this.detallesTraslado.push(
      this.fb.group({
        productoId: ['', Validators.required],
        bodegaDestinoId: ['', Validators.required],
        cantidad: ['', [Validators.required, Validators.pattern(CANTIDAD_POSITIVA)]],
        disponible: [null as string | null],
        unidad: [''],
        lote: [null as string | null],
        fechaVencimiento: [null as string | null],
      }),
    );
  }
  actualizarDisponibleTraslado(i: number) {
    const l = this.detallesTraslado.at(i);
    const v: any = l.value;
    const b = this.trasladoForm.controls.bodegaId.value;
    l.patchValue(
      { unidad: this.unidadProducto(v.productoId), disponible: null },
      { emitEvent: false },
    );
    if (!b || !v.productoId) return;
    this.service.existenciasCompletas(b, v.productoId).subscribe({
      next: (r) => {
        const f = r.find(
          (x) =>
            (x.lote ?? null) === (v.lote || null) &&
            (x.fechaVencimiento ?? null) === (v.fechaVencimiento || null),
        );
        l.patchValue(
          {
            disponible: f?.inventarioDisponible ?? null,
            unidad: f?.unidad ?? this.unidadProducto(v.productoId),
          },
          { emitEvent: false },
        );
      },
    });
  }
  claveTraslado(d: any) {
    return [d.productoId, d.bodegaDestinoId, d.lote || '', d.fechaVencimiento || ''].join('|');
  }
  duplicadaTraslado(i: number) {
    const ds: any[] = this.trasladoForm.getRawValue().detalles as any[];
    return ds.filter((d) => this.claveTraslado(d) === this.claveTraslado(ds[i])).length > 1;
  }
  totalEnviado(i: number) {
    const d: any = this.detallesTraslado.at(i).value;
    return decimal(
      (this.trasladoForm.getRawValue().detalles as any[])
        .filter(
          (x) =>
            x.productoId === d.productoId &&
            (x.lote || null) === (d.lote || null) &&
            (x.fechaVencimiento || null) === (d.fechaVencimiento || null),
        )
        .reduce((s, x) => s + (mil(x.cantidad) ?? 0n), 0n),
    );
  }
  quitarTraslado(i: number) {
    this.detallesTraslado.removeAt(i);
    this.trasladoForm.markAsDirty();
    this.trasladoForm.updateValueAndValidity({ emitEvent: true });
  }
  guardarTraslado() {
    if (!this.session.hasPermission('Inventario.Trasladar')) return;
    this.trasladoForm.markAllAsTouched();
    if (this.trasladoForm.invalid || !this.detallesTraslado.length || this.saving()) return;
    const v: any = this.trasladoForm.getRawValue();
    if (v.detalles.some((d: any) => d.bodegaDestinoId === v.bodegaId)) {
      this.error.set('La bodega de destino debe ser distinta del origen.');
      return;
    }
    if (v.detalles.some((_: any, i: number) => this.duplicadaTraslado(i))) {
      this.error.set('Hay líneas duplicadas para el mismo producto, destino, lote y vencimiento.');
      return;
    }
    if (
      v.detalles.some(
        (d: any, i: number) =>
          mil(d.disponible) === null || mil(this.totalEnviado(i))! > mil(d.disponible)!,
      )
    ) {
      this.error.set('El total solicitado excede las existencias o el disponible está pendiente.');
      return;
    }
    const firma = JSON.stringify(v);
    if (!this.trasladoPendiente || this.trasladoPendiente.firma !== firma)
      this.trasladoPendiente = { firma, idempotencia: crypto.randomUUID() };
    const body = {
      bodegaId: v.bodegaId,
      nota: v.nota,
      idempotencia: this.trasladoPendiente.idempotencia,
      detalles: v.detalles.map(({ disponible, unidad, fechaVencimientoOriginal, ...d }: any) => d),
    };
    this.saving.set(true);
    this.service
      .crearTraslado(body)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (r) => {
          this.trasladoPendiente = null;
          this.seleccionado.set(r.data);
          this.trasladoForm.reset({ bodegaId: '', nota: '' });
          this.detallesTraslado.clear();
          this.editorTraslado.set(false);
          this.consultar();
        },
        error: async (e) => this.error.set(await mensajeError(e)),
      });
  }
  abrirConteo(c: Conteo) {
    if (this.saving() || this.processing()) return;
    this.service.conteo(c.id).subscribe({
      next: (r) => {
        this.seleccionado.set(r.data);
        if (r.data.estado === 'BORRADOR' && this.puedeGuardarConteo()) {
          this.conteoPendiente = null;
          this.cargarFormularioConteo(r.data);
        } else {
          this.editorConteo.set(false);
        }
      },
      error: async (e) => this.error.set(await mensajeError(e)),
    });
  }
  recargarConteo() {
    const bodegaId = this.conteoForm.getRawValue().bodegaId;
    if (!bodegaId || this.conteoForm.disabled || this.saving() || this.processing()) return;
    const productos = [
      ...new Set((this.detallesConteo.getRawValue() as any[]).map((d) => d.productoId as string)),
    ];
    if (!productos.length) return;
    this.processing.set(true);
    forkJoin(productos.map((id) => this.service.existenciasCompletas(bodegaId, id)))
      .pipe(finalize(() => this.processing.set(false)))
      .subscribe({
        next: (resultados) => {
          this.detallesConteo.controls.forEach((linea) => {
            const d = linea.getRawValue();
            const producto = this.catalogos().productos.find((p) => p.id === d.productoId);
            const fila = resultados[productos.indexOf(d.productoId)].find(
              (x) =>
                x.unidadMedidaId === producto?.unidadMedidaId &&
                (x.lote || '') === (d.lote || '') &&
                (x.fechaVencimiento || '') === (d.fechaVencimiento || ''),
            );
            linea.patchValue({ cantidadSistema: fila ? cantidadFisica(fila) : '0' });
          });
          this.conteoForm.markAsDirty();
          this.stockConflict.set(false);
          this.conteoPendiente = null;
          this.error.set(
            'Existencias actualizadas. Verifique el conteo antes de volver a guardar.',
          );
          this.changeDetector.markForCheck();
        },
        error: async (e) => this.error.set(await mensajeError(e)),
      });
  }
  abrirMovimiento(id: string) {
    this.service.movimiento(id).subscribe({
      next: (r) => this.movimientoSeleccionado.set(r.data),
      error: async (e) => this.error.set(await mensajeError(e)),
    });
  }
  abrirOrigen(origen: string, operacionId: string | null) {
    if (!operacionId) return;
    if (origen === 'AJUSTE_CONTEO')
      this.service.conteo(operacionId).subscribe({
        next: (r) => {
          this.seleccionado.set(r.data);
          this.editorConteo.set(false);
        },
        error: async (e) => this.error.set(await mensajeError(e)),
      });
    if (origen === 'TRASLADO')
      this.service.traslado(operacionId).subscribe({
        next: (r) => this.seleccionado.set(r.data),
        error: async (e) => this.error.set(await mensajeError(e)),
      });
  }
  abrirTraslado(t: Traslado) {
    this.service.traslado(t.id).subscribe({
      next: (r) => this.seleccionado.set(r.data),
      error: async (e) => this.error.set(await mensajeErrorExportacion(e)),
    });
  }
  informeColumnas() {
    return this.informeTipo() === 'control-estadistico'
      ? [
          ['codigo', 'Código'],
          ['nombre', 'Producto'],
          ['descripcion', 'Descripción'],
          ['categoria', 'Categoría'],
          ['tipoProducto', 'Tipo MP/PT'],
          ['clasificacion', 'Clasificación'],
          ['unidad', 'Unidad'],
          ['frecuencia', 'Frecuencia'],
          ['inventarioDisponible', 'Disponible'],
          ['entradas', 'Entradas'],
          ['salidas', 'Salidas'],
          ['movimientoNeto', 'Movimiento neto'],
          ['promedioMensual', 'Promedio mensual'],
          ['stockSeguridad', 'Stock seguridad'],
        ]
      : [
          ['fecha', 'Fecha'],
          ['numeroDocumento', 'Documento'],
          ['tipoDocumento', 'Tipo dcto.'],
          ['codigo', 'Código'],
          ['nombre', 'Producto'],
          ['bodega', 'Bodega'],
          ['unidad', 'Unidad'],
          ['lote', 'Lote'],
          ['origen', 'Origen'],
          ['sentido', 'Sentido'],
          ['cantidad', 'Cantidad'],
        ];
  }
  valorInforme(row: any, key: string) {
    if (key === 'tipoDocumento') return tipoDcto(row.tipoDocumento);
    if (row[key] === null && (key === 'inventarioDisponible' || key === 'saldo'))
      return 'Pendiente de clasificación';
    return this.mostrar(row[key]);
  }
  mostrar(v: unknown) {
    return v === null || v === undefined ? '—' : String(v);
  }
  async exportar(formato: 'xlsx' | 'pdf') {
    if (
      !this.fechasValidas() ||
      (this.vista() === 'kardex' && !this.filtros.controls.productoId.value)
    ) {
      this.error.set('Complete los filtros requeridos para exportar.');
      return;
    }
    this.service
      .exportar(
        this.vista() === 'kardex' ? 'kardex' : this.informeTipo(),
        this.filtrosActuales(),
        formato,
      )
      .subscribe({
        next: (r) => {
          if (!r.body) return;
          const u = URL.createObjectURL(r.body);
          const a = document.createElement('a');
          a.href = u;
          a.download = 'inventario.' + formato;
          a.click();
          setTimeout(() => URL.revokeObjectURL(u), 0);
        },
        error: async (e) => this.error.set(await mensajeError(e)),
      });
  }
  keys(row: Record<string, unknown>) {
    return Object.keys(row).filter(
      (k) =>
        ![
          'productoId',
          'categoriaProductoId',
          'unidadMedidaId',
          'detalleId',
          'movimientoInventarioId',
        ].includes(k),
    );
  }
}
