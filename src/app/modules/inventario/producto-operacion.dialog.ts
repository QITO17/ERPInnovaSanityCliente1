import { Component, DestroyRef, ViewChild, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, of, switchMap, timer, map } from 'rxjs';
import { Catalogos, Existencia, InventarioService, mensajeError } from './inventario.service';
import { mil, cantidadSinCeros, cantidadFisica } from './inventario.utils';
import { SearchableSelect } from '../../shared/searchable-select/searchable-select';
type Lote = {
  lote: string | null;
  fechaVencimiento: string | null;
  unidadMedidaId: string;
  existencia: Existencia;
};
export interface LineaCapturada {
  productoId: string;
  lote: string | null;
  fechaVencimiento: string | null;
  fechaVencimientoOriginal: string | null;
  unidadMedidaId: string;
  unidad: string;
  cantidad: string;
  disponible: string | null;
  bodegaDestinoId: string;
}
@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatCheckboxModule,
    MatIconModule,
    SearchableSelect,
  ],
  template: ` <h2 mat-dialog-title>
      {{ data.linea ? 'Editar producto del' : 'Agregar producto al' }}
      {{ data.tipo === 'conteos' ? 'conteo' : 'traslado' }}
    </h2>
    <mat-dialog-content>
      <p class="dialog-context">
        <mat-icon>warehouse</mat-icon>
        {{ data.tipo === 'conteos' ? 'Bodega del conteo' : 'Bodega origen' }}:
        <strong>{{ data.bodegaNombre }}</strong>
      </p>
      <form [formGroup]="form" (keydown.enter)="enter($event)" class="capture">
        <app-searchable-select
          class="full"
          #producto
          label="Producto"
          formControlName="productoId"
          [options]="opcionesProductos"
          placeholder="Buscar por código o nombre..."
          (selectionChange)="cambiarProducto()"
        />
        @if (productoSeleccionado(); as productoElegido) {
          <p class="product-rules" role="status">
            <strong>{{ nombreTipoProducto(productoElegido.tipoProducto) }}</strong>
            @if (requiereLote()) {
              <span>Lote obligatorio *</span>
            }
            @if (requiereVencimiento()) {
              <span>Vencimiento obligatorio *</span>
            }
          </p>
        }
        @if (data.tipo === 'conteos') {
          <section
            class="new-stock-card full"
            [class.active]="form.controls.nuevoLote.value"
            aria-label="Ingreso de inventario inicial o lote nuevo"
          >
            <mat-checkbox
              formControlName="nuevoLote"
              (change)="cambiarModoLote()"
              aria-describedby="ayuda-inventario-inicial"
            >
              Ingresar inventario inicial o un lote no listado
            </mat-checkbox>
            <p id="ayuda-inventario-inicial">
              Activa esta opción si el producto aún no tiene inventario en esta bodega o si el lote
              que encontraste no aparece en la lista. El producto debe estar creado en el catálogo.
            </p>
            @if (form.controls.nuevoLote.value) {
              <p class="mode-help">
                Completa los datos del lote y la cantidad contada. El sistema calculará el ajuste al
                guardar el conteo.
              </p>
            }
          </section>
        }
        @if (!form.controls.nuevoLote.value) {
          <mat-form-field subscriptSizing="dynamic"
            ><mat-label>{{
              data.tipo === 'conteos' ? 'Existencia registrada' : 'Existencia de origen'
            }}</mat-label
            ><input
              matInput
              formControlName="texto"
              [matAutocomplete]="auto"
              (input)="buscar()"
            /><mat-autocomplete
              #auto="matAutocomplete"
              [displayWith]="etiqueta"
              (optionSelected)="seleccionar($event.option.value)"
            >
              @for (o of opciones(); track clave(o)) {
                <mat-option [value]="o"
                  >{{ o.lote || 'Sin lote' }} ·
                  {{ o.fechaVencimiento || 'Sin vencimiento' }}
                  @if (data.tipo === 'traslados' && esRecomendado(o)) {
                    · Recomendado FEFO
                  }
                </mat-option>
              }</mat-autocomplete
            ><mat-hint>
              @if (data.tipo === 'traslados' && recomendado(); as lote) {
                FEFO recomienda {{ lote.lote || 'Sin lote' }} (vence
                {{ lote.fechaVencimiento || 'sin fecha' }}). Puede escoger otro lote.
              } @else if (data.tipo === 'traslados') {
                Seleccione la existencia que se trasladará. Puede ser una existencia sin lote.
              } @else {
                Busca el lote que vas a contar. Para inventario inicial, activa la tarjeta de
                arriba.
              }
            </mat-hint></mat-form-field
          >
          <mat-form-field
            ><mat-label>Fecha de vencimiento</mat-label
            ><input matInput [value]="seleccion()?.fechaVencimiento || ''" readonly
          /></mat-form-field>
        } @else {
          <mat-form-field>
            <mat-label>Lote encontrado</mat-label>
            <input
              matInput
              formControlName="loteNuevo"
              maxlength="100"
              [required]="requiereLote()"
            />
            <mat-error>El lote es obligatorio para este producto.</mat-error>
          </mat-form-field>
          <mat-form-field>
            <mat-label>Fecha de vencimiento</mat-label>
            <input
              matInput
              type="date"
              formControlName="fechaVencimientoNueva"
              [required]="requiereVencimiento()"
            />
            <mat-error
              >Registra una fecha válida; es obligatoria cuando el producto lo requiere.</mat-error
            >
          </mat-form-field>
        }
        @if (data.tipo === 'traslados') {
          <p>
            El vencimiento se conserva. Cambiarlo estará disponible cuando el sistema permita
            distinguir origen y destino.
          </p>
        }
        <section class="quantity-section full">
          <div class="section-heading">
            <h3>
              {{ data.tipo === 'conteos' ? 'Cantidades del conteo' : 'Cantidad a trasladar' }}
            </h3>
            <span
              >Unidad: <strong>{{ unidadSeleccionada() || '—' }}</strong></span
            >
          </div>
          <div class="quantity-grid">
            <mat-form-field subscriptSizing="dynamic"
              ><mat-label>{{
                data.tipo === 'conteos' ? 'Cantidad del sistema' : 'Disponible en origen'
              }}</mat-label
              ><input
                matInput
                data-testid="cantidad-sistema"
                [value]="cantidadSistema()"
                readonly
                [disabled]="form.controls.nuevoLote.value"
              />
              @if (form.controls.nuevoLote.value) {
                <mat-hint>Se calcula automáticamente; no debes diligenciarla.</mat-hint>
              } @else if (data.tipo === 'conteos') {
                <mat-hint>Saldo registrado para comparar con lo que encontraste.</mat-hint>
              }
            </mat-form-field>
            <mat-form-field subscriptSizing="dynamic"
              ><mat-label>{{
                data.tipo === 'conteos' ? 'Cantidad contada' : 'Cantidad a trasladar'
              }}</mat-label
              ><input
                matInput
                formControlName="cantidad"
                inputmode="decimal"
                (keydown.enter)="agregarEnter($event)"
              /><mat-error>Máximo 12 enteros y 3 decimales.</mat-error></mat-form-field
            >
          </div>
          @if (
            form.controls.nuevoLote.value &&
            productoSeleccionado() &&
            !cargando() &&
            !consultaFallida()
          ) {
            <p class="balance-help" role="status">
              <mat-icon>info_outline</mat-icon>
              @if (existenciaNueva()) {
                <span
                  >Esta combinación de lote y vencimiento ya está registrada. Se usará su saldo
                  actual ({{ cantidadSistema() }}) para calcular la diferencia.</span
                >
              } @else {
                <span
                  >Este lote parte de cero en esta bodega. La cantidad contada será su saldo al
                  guardar el conteo.</span
                >
              }
            </p>
          }
        </section>
        @if (data.tipo === 'traslados') {
          <mat-form-field class="full">
            <mat-label>Bodega destino</mat-label
            ><mat-select formControlName="bodegaDestinoId">
              @for (b of data.catalogos.bodegas; track b.id) {
                @if (b.estado !== false && b.id !== data.bodegaId) {
                  <mat-option [value]="b.id">{{ b.nombre }}</mat-option>
                }
              }
            </mat-select>
          </mat-form-field>
        }
      </form>
      @if (cargando()) {
        <p role="status">Consultando…</p>
      }
      @if (error()) {
        <p role="alert">{{ error() }}</p>
      }
      @if (!cargando() && motivoBloqueoCaptura(); as motivo) {
        <p id="captura-ayuda-guardado" class="capture-help" role="status">{{ motivo }}</p>
      }
      @if (consultaFallida()) {
        <button mat-stroked-button type="button" (click)="buscar()">
          Volver a consultar existencias
        </button>
      }
      @if (agregado()) {
        <p role="status">Producto agregado. Puede capturar otro.</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions
      ><button mat-button mat-dialog-close>Cerrar</button
      ><button
        mat-flat-button
        [disabled]="cargando() || !capturaValida() || form.invalid"
        [attr.aria-describedby]="motivoBloqueoCaptura() ? 'captura-ayuda-guardado' : null"
        (click)="agregar()"
      >
        {{ data.linea ? 'Guardar cambios' : 'Agregar producto' }}
      </button></mat-dialog-actions
    >`,
  styles: [
    `
      .capture {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 20px 16px;
        padding-top: 12px;
      }
      .capture > p,
      .full {
        grid-column: 1/-1;
      }
      .capture mat-form-field {
        width: 100%;
        min-width: 0;
      }
      .capture-help {
        color: #62594e;
        font-size: 13px;
        line-height: 1.5;
      }
      .dialog-context {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin: 0 0 8px;
        font-size: 14px;
      }
      .dialog-context mat-icon {
        color: #78654d;
      }
      .product-rules {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin: -12px 0 0;
        color: #62594e;
        font-size: 13px;
      }
      .product-rules span {
        padding: 3px 8px;
        border-radius: 6px;
        background: #f4eee4;
      }
      .new-stock-card {
        border: 1px solid #ded8cf;
        border-radius: 12px;
        background: #faf9f6;
        padding: 14px 16px;
      }
      .new-stock-card.active {
        border-color: #a27a36;
        background: #fff8e9;
      }
      .new-stock-card p {
        margin: 6px 0 0 44px;
        color: #655e55;
        font-size: 13px;
        line-height: 1.55;
      }
      .new-stock-card .mode-help {
        color: #72501c;
        font-weight: 500;
      }
      .quantity-section {
        border-top: 1px solid #e6e1d9;
        padding-top: 18px;
      }
      .section-heading {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 14px;
      }
      .section-heading h3 {
        margin: 0;
        font-size: 15px;
        font-weight: 600;
      }
      .section-heading span {
        color: #62594e;
        font-size: 13px;
      }
      .quantity-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 20px 16px;
      }
      .balance-help {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        padding: 10px 12px;
        background: #f4f2ed;
        border-radius: 8px;
        font-size: 13px;
        line-height: 1.5;
        margin: 14px 0 0;
      }
      .balance-help mat-icon {
        flex-shrink: 0;
        font-size: 20px;
        width: 20px;
        height: 20px;
      }
      mat-dialog-actions {
        gap: 8px;
        justify-content: flex-end;
      }
      @media (max-width: 600px) {
        .capture,
        .quantity-grid {
          grid-template-columns: 1fr;
        }
        .new-stock-card {
          padding: 12px;
        }
        .new-stock-card p {
          margin-left: 0;
        }
      }
    `,
  ],
})
export class ProductoOperacionDialog {
  readonly data = inject<{
    tipo: 'conteos' | 'traslados';
    bodegaId: string;
    bodegaNombre: string;
    catalogos: Catalogos;
    productoId?: string;
    linea?: LineaCapturada;
    agregar: (linea: LineaCapturada) => string | null;
  }>(MAT_DIALOG_DATA);
  private api = inject(InventarioService);
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);
  private dialogRef = inject(MatDialogRef<ProductoOperacionDialog>, { optional: true });
  @ViewChild('producto') producto?: SearchableSelect;
  @ViewChild(MatAutocompleteTrigger) autocomplete?: MatAutocompleteTrigger;
  readonly form = this.fb.nonNullable.group({
    productoId: [this.data.linea?.productoId ?? this.data.productoId ?? '', Validators.required],
    texto: this.fb.control<string | Lote>(''),
    nuevoLote: [false],
    loteNuevo: [this.data.linea?.lote ?? '', Validators.maxLength(100)],
    fechaVencimientoNueva: [this.data.linea?.fechaVencimiento ?? ''],
    cantidad: [
      this.data.linea?.cantidad ?? '',
      [Validators.required, Validators.pattern(/^\d{1,12}(\.\d{1,3})?$/)],
    ],
    bodegaDestinoId: ['', this.data.tipo === 'traslados' ? Validators.required : []],
  });
  readonly opciones = signal<Lote[]>([]);
  readonly existencias = signal<Existencia[]>([]);
  readonly recomendado = signal<Lote | null>(null);
  readonly seleccion = signal<Lote | null>(null);
  readonly saldo = signal<Existencia | null>(null);
  readonly error = signal('');
  readonly cargando = signal(false);
  readonly consultaFallida = signal(false);
  readonly agregado = signal(false);
  private busqueda = new Subject<void>();
  private inicializarEdicion = !!this.data.linea;
  private restaurarExistencia = false;
  etiqueta = (o: Lote | string | null) =>
    typeof o === 'object' && o ? o.lote || 'Sin lote' : o || '';
  clave(o: Lote) {
    return JSON.stringify([o.unidadMedidaId, o.lote, o.fechaVencimiento]);
  }
  esRecomendado(o: Lote) {
    const recomendado = this.recomendado();
    return !!recomendado && this.clave(recomendado) === this.clave(o);
  }
  private ordenarFefo(a: Lote, b: Lote) {
    const fechaA = a.fechaVencimiento?.slice(0, 10) || '9999-12-31';
    const fechaB = b.fechaVencimiento?.slice(0, 10) || '9999-12-31';
    return fechaA.localeCompare(fechaB) || (a.lote || '').localeCompare(b.lote || '');
  }
  productoSeleccionado() {
    const productoId = this.form.controls.productoId.value;
    return this.data.catalogos.productos.find((producto) => producto.id === productoId);
  }
  get opcionesProductos() {
    return this.data.catalogos.productos
      .filter((p) => p.estado !== false)
      .map((p) => ({ id: p.id, label: `${p.codigo ?? ''} · ${p.nombre}` }));
  }
  private categoriaSeleccionada() {
    return this.data.catalogos.categorias.find(
      (c) => c.id === this.productoSeleccionado()?.categoriaProductoId,
    );
  }
  requiereLote() {
    return (
      this.categoriaSeleccionada()?.requiereLote ??
      this.productoSeleccionado()?.requiereLote ??
      false
    );
  }
  requiereVencimiento() {
    return (
      this.categoriaSeleccionada()?.requiereFechaVencimiento ??
      this.productoSeleccionado()?.requiereFechaVencimiento ??
      false
    );
  }
  nombreTipoProducto(tipo?: string) {
    return (
      (
        {
          MP: 'Materia prima',
          PT: 'Producto terminado',
          SE: 'Semielaborado',
          INSUMO: 'Insumo',
          EMPAQUE: 'Empaque',
        } as Record<string, string>
      )[tipo ?? ''] ?? 'Producto'
    );
  }
  existenciaNueva() {
    const v = this.form.getRawValue();
    return this.existencias().find(
      (e) =>
        e.productoId === v.productoId &&
        e.unidadMedidaId === this.productoSeleccionado()?.unidadMedidaId &&
        (e.lote ?? '') === v.loteNuevo.trim() &&
        (e.fechaVencimiento ?? '') === v.fechaVencimientoNueva,
    );
  }
  unidadSeleccionada() {
    if (!this.form.controls.nuevoLote.value && this.saldo()) return this.saldo()!.unidad;
    const producto = this.productoSeleccionado();
    return (
      this.data.catalogos.unidades.find((unidad) => unidad.id === producto?.unidadMedidaId)
        ?.nombre ?? ''
    );
  }
  cantidadSistema() {
    if (this.cargando()) return 'Consultando…';
    if (this.consultaFallida()) return 'No disponible';
    if (!this.productoSeleccionado()) return 'Selecciona un producto';
    const existencia = this.form.controls.nuevoLote.value ? this.existenciaNueva() : this.saldo();
    const cantidad = existencia
      ? ((this.data.tipo === 'conteos'
          ? cantidadFisica(existencia)
          : existencia.inventarioDisponible) ?? 'Pendiente de clasificación')
      : this.form.controls.nuevoLote.value
        ? '0'
        : 'Selecciona una existencia';
    return this.data.tipo === 'conteos' ? cantidadSinCeros(cantidad) : cantidad;
  }
  capturaValida() {
    if (this.consultaFallida() || this.cargando()) return false;
    return this.form.controls.nuevoLote.value
      ? this.data.tipo === 'conteos' && !!this.productoSeleccionado()
      : !!this.saldo() &&
          !!this.seleccion() &&
          this.saldo()?.productoId === this.form.controls.productoId.value;
  }
  motivoBloqueoCaptura(): string | null {
    if (this.cargando()) return null;
    if (this.consultaFallida())
      return 'Vuelve a consultar las existencias antes de guardar. No se puede asumir un saldo de cero si la consulta falló.';
    if (!this.productoSeleccionado()) return 'Selecciona un producto de la lista del catálogo.';
    if (!this.capturaValida())
      return this.data.tipo === 'conteos'
        ? 'Selecciona una existencia o activa la opción de inventario inicial o lote no listado.'
        : 'Selecciona la existencia que vas a trasladar.';
    if (this.form.controls.nuevoLote.value) {
      if (this.form.controls.loteNuevo.invalid) return 'Completa el lote (máximo 100 caracteres).';
      if (this.form.controls.fechaVencimientoNueva.invalid)
        return 'Completa la fecha de vencimiento requerida con una fecha válida.';
    }
    if (this.form.controls.cantidad.hasError('required'))
      return this.data.tipo === 'conteos'
        ? 'Registra la cantidad contada.'
        : 'Registra la cantidad a trasladar.';
    if (this.form.controls.cantidad.invalid)
      return 'La cantidad debe tener máximo 12 enteros y 3 decimales separados por punto. Ejemplo: 25.5.';
    if (this.form.controls.bodegaDestinoId.invalid) return 'Selecciona la bodega destino.';
    return this.form.invalid ? 'Revisa los campos obligatorios para continuar.' : null;
  }
  constructor() {
    this.busqueda
      .pipe(
        switchMap(() => {
          const id = this.form.controls.productoId.value;
          const texto = this.form.controls.texto.value;
          return id
            ? timer(250).pipe(
                switchMap(() => this.api.existenciasCompletas(this.data.bodegaId, id)),
                map((existencias) => {
                  this.existencias.set(existencias);
                  const lotes = existencias
                    .filter(
                      (e) =>
                        this.data.tipo === 'conteos' ||
                        ((mil(e.inventarioDisponible) ?? 0n) > 0n &&
                          e.estadoLote !== 'CONGELADO' &&
                          e.bloqueoActivo?.estado !== 'CONGELADO'),
                    )
                    .map((existencia) => ({
                      lote: existencia.lote,
                      fechaVencimiento: existencia.fechaVencimiento,
                      unidadMedidaId: existencia.unidadMedidaId,
                      existencia,
                    }))
                    .sort((a, b) => this.ordenarFefo(a, b));
                  const unicos = Array.from(new Map(lotes.map((o) => [this.clave(o), o])).values());
                  this.recomendado.set(this.data.tipo === 'traslados' ? (unicos[0] ?? null) : null);
                  const filtro = typeof texto === 'string' ? texto.toLowerCase() : '';
                  return unicos.filter((o) =>
                    `${o.lote || 'Sin lote'} ${o.fechaVencimiento || ''}`
                      .toLowerCase()
                      .includes(filtro),
                  );
                }),
                catchError((e) => {
                  this.consultaFallida.set(true);
                  void mensajeError(e).then((m) => {
                    if (this.form.controls.productoId.value === id) this.error.set(m);
                  });
                  return of([]);
                }),
              )
            : of([]);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((os) => {
        this.opciones.set(os);
        this.cargando.set(false);
        if (!this.consultaFallida() && (this.inicializarEdicion || this.restaurarExistencia)) {
          const existencia = this.existenciaNueva();
          if (this.inicializarEdicion) {
            this.form.controls.nuevoLote.setValue(!existencia);
            this.configurarValidadoresNuevoLote();
          }
          if (existencia) {
            const opcion = os.find((o) => o.existencia === existencia);
            if (opcion) {
              this.form.controls.texto.setValue(opcion, { emitEvent: false });
              this.seleccionar(opcion);
            }
          }
          this.inicializarEdicion = false;
          this.restaurarExistencia = false;
        }
      });
    if (this.data.linea) {
      this.configurarValidadoresNuevoLote();
      this.buscar();
    } else if (this.data.productoId) this.cambiarProducto();
  }
  cambiarProducto() {
    this.inicializarEdicion = false;
    this.restaurarExistencia = false;
    this.form.patchValue({ texto: '', cantidad: '', loteNuevo: '', fechaVencimientoNueva: '' });
    this.configurarValidadoresNuevoLote();
    this.buscar();
  }
  cambiarModoLote() {
    this.inicializarEdicion = false;
    const seleccion = this.seleccion();
    if (this.form.controls.nuevoLote.value && seleccion) {
      this.form.patchValue({
        loteNuevo: seleccion.lote ?? '',
        fechaVencimientoNueva: seleccion.fechaVencimiento ?? '',
      });
    }
    this.restaurarExistencia = !this.form.controls.nuevoLote.value;
    this.seleccion.set(null);
    this.saldo.set(null);
    this.error.set('');
    this.agregado.set(false);
    this.configurarValidadoresNuevoLote();
    this.form.controls.texto.setValue('', { emitEvent: false });
    this.buscar();
  }
  private configurarValidadoresNuevoLote() {
    const lote = this.form.controls.loteNuevo;
    const vencimiento = this.form.controls.fechaVencimientoNueva;
    const nuevo = this.form.controls.nuevoLote.value;
    lote.setValidators([
      Validators.maxLength(100),
      ...(nuevo && this.requiereLote() ? [Validators.required, Validators.pattern(/\S/)] : []),
    ]);
    vencimiento.setValidators([
      ...(nuevo && this.requiereVencimiento() ? [Validators.required] : []),
      (control) =>
        !control.value ||
        (/^\d{4}-\d{2}-\d{2}$/.test(control.value) &&
          Number.isFinite(Date.parse(control.value)) &&
          new Date(control.value).toISOString().slice(0, 10) === control.value)
          ? null
          : { fecha: true },
    ]);
    lote.updateValueAndValidity({ emitEvent: false });
    vencimiento.updateValueAndValidity({ emitEvent: false });
  }
  buscar() {
    this.consultaFallida.set(false);
    this.seleccion.set(null);
    this.saldo.set(null);
    this.opciones.set([]);
    this.existencias.set([]);
    this.recomendado.set(null);
    this.error.set('');
    this.cargando.set(true);
    this.busqueda.next();
  }
  seleccionar(o: Lote) {
    this.seleccion.set(o);
    this.saldo.set(o.existencia);
    this.cargando.set(false);
  }
  enter(e: Event) {
    if (!this.autocomplete?.panelOpen) e.preventDefault();
  }
  agregarEnter(e: Event) {
    e.preventDefault();
    e.stopPropagation();
    if (!this.autocomplete?.panelOpen) this.agregar();
  }
  agregar() {
    this.form.markAllAsTouched();
    const o = this.seleccion(),
      s = this.saldo(),
      v = this.form.getRawValue();
    if (this.cargando() || !this.capturaValida() || this.form.invalid) return;
    const producto = this.productoSeleccionado();
    const loteNuevo = v.loteNuevo.trim() || null;
    const fechaNueva = v.fechaVencimientoNueva || null;
    const esNuevo = v.nuevoLote;
    if (!producto || (!esNuevo && (!o || !s))) return;
    const existencia = esNuevo ? this.existenciaNueva() : s;
    const disponible = existencia
      ? this.data.tipo === 'conteos'
        ? cantidadFisica(existencia)
        : existencia.inventarioDisponible
      : '0';
    if (disponible === null) {
      this.error.set(
        'El saldo está pendiente de clasificación. Revisa sus movimientos antes de contar.',
      );
      return;
    }
    const error = this.data.agregar({
      productoId: v.productoId,
      lote: esNuevo ? loteNuevo : o!.lote,
      fechaVencimiento: esNuevo ? fechaNueva : o!.fechaVencimiento,
      fechaVencimientoOriginal: esNuevo ? fechaNueva : o!.fechaVencimiento,
      unidadMedidaId: esNuevo ? (producto.unidadMedidaId ?? '') : o!.unidadMedidaId,
      unidad: esNuevo ? this.unidadSeleccionada() : s!.unidad,
      cantidad: v.cantidad,
      disponible,
      bodegaDestinoId: v.bodegaDestinoId,
    });
    if (error) {
      this.error.set(error);
      return;
    }
    if (this.data.linea) {
      this.dialogRef?.close(true);
      return;
    }
    this.form.reset();
    this.configurarValidadoresNuevoLote();
    this.buscar();
    this.agregado.set(true);
    setTimeout(() => this.producto?.focus());
  }
}
