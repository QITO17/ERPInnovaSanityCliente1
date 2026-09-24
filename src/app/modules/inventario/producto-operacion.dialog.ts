import { Component, DestroyRef, ViewChild, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelect, MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, of, switchMap, timer, map } from 'rxjs';
import { Catalogos, Existencia, InventarioService, mensajeError } from './inventario.service';
import { mil } from './inventario.utils';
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
  ],
  template: ` <h2 mat-dialog-title>
      Agregar producto al {{ data.tipo === 'conteos' ? 'conteo' : 'traslado' }}
    </h2>
    <mat-dialog-content
      ><p>Bodega origen: {{ data.bodegaNombre }}</p>
      <form [formGroup]="form" (keydown.enter)="enter($event)" class="capture">
        <mat-form-field
          ><mat-label>Producto</mat-label
          ><mat-select #producto formControlName="productoId" (selectionChange)="cambiarProducto()">
            @for (p of data.catalogos.productos; track p.id) {
              @if (p.estado !== false) {
                <mat-option [value]="p.id">{{ p.codigo }} · {{ p.nombre }}</mat-option>
              }
            }
          </mat-select></mat-form-field
        >
        <mat-form-field
          ><mat-label>Lote</mat-label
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
                }</mat-option
              >
            }</mat-autocomplete
          ><mat-hint>
            @if (data.tipo === 'traslados' && recomendado(); as lote) {
              FEFO recomienda {{ lote.lote || 'Sin lote' }} (vence
              {{ lote.fechaVencimiento || 'sin fecha' }}). Puede escoger otro lote.
            } @else {
              Seleccione un lote de las existencias actuales.
            }
          </mat-hint></mat-form-field
        >
        <mat-form-field
          ><mat-label>Vencimiento</mat-label
          ><input matInput [value]="seleccion()?.fechaVencimiento || ''" readonly
        /></mat-form-field>
        @if (data.tipo === 'traslados') {
          <p>
            El vencimiento se conserva. Cambiarlo estará disponible cuando el sistema permita
            distinguir origen y destino.
          </p>
        }
        <mat-form-field
          ><mat-label>{{
            data.tipo === 'conteos' ? 'Cantidad del sistema' : 'Disponible en origen'
          }}</mat-label
          ><input
            matInput
            [value]="saldo()?.inventarioDisponible ?? 'Pendiente de clasificación'"
            readonly
        /></mat-form-field>
        <p>Unidad: {{ saldo()?.unidad || '—' }}</p>
        @if (data.tipo === 'traslados') {
          <mat-form-field
            ><mat-label>Bodega destino</mat-label
            ><mat-select formControlName="bodegaDestinoId">
              @for (b of data.catalogos.bodegas; track b.id) {
                @if (b.estado !== false && b.id !== data.bodegaId) {
                  <mat-option [value]="b.id">{{ b.nombre }}</mat-option>
                }
              }
            </mat-select></mat-form-field
          >
        }
        <mat-form-field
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
      </form>
      @if (cargando()) {
        <p role="status">Consultando…</p>
      }
      @if (error()) {
        <p role="alert">{{ error() }}</p>
      }
      @if (agregado()) {
        <p role="status">Producto agregado. Puede capturar otro.</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions
      ><button mat-button mat-dialog-close>Cerrar</button
      ><button
        mat-flat-button
        [disabled]="cargando() || !saldo() || !seleccion() || form.invalid"
        (click)="agregar()"
      >
        Agregar producto
      </button></mat-dialog-actions
    >`,
  styles: [
    `
      .capture {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
        padding-top: 12px;
      }
      .capture p {
        grid-column: 1/-1;
      }
      @media (max-width: 600px) {
        .capture {
          grid-template-columns: 1fr;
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
    agregar: (linea: LineaCapturada) => string | null;
  }>(MAT_DIALOG_DATA);
  private api = inject(InventarioService);
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);
  @ViewChild('producto') producto?: MatSelect;
  @ViewChild(MatAutocompleteTrigger) autocomplete?: MatAutocompleteTrigger;
  readonly form = this.fb.nonNullable.group({
    productoId: [this.data.productoId ?? '', Validators.required],
    texto: this.fb.control<string | Lote>(''),
    cantidad: ['', [Validators.required, Validators.pattern(/^\d{1,12}(\.\d{1,3})?$/)]],
    bodegaDestinoId: ['', this.data.tipo === 'traslados' ? Validators.required : []],
  });
  readonly opciones = signal<Lote[]>([]);
  readonly recomendado = signal<Lote | null>(null);
  readonly seleccion = signal<Lote | null>(null);
  readonly saldo = signal<Existencia | null>(null);
  readonly error = signal('');
  readonly cargando = signal(false);
  readonly agregado = signal(false);
  private busqueda = new Subject<void>();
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
                  const lotes = existencias
                    .filter(
                      (e) =>
                        this.data.tipo === 'conteos' ||
                        (mil(e.inventarioDisponible) ?? 0n) > 0n,
                    )
                    .map((existencia) => ({
                      lote: existencia.lote,
                      fechaVencimiento: existencia.fechaVencimiento,
                      unidadMedidaId: existencia.unidadMedidaId,
                      existencia,
                    }))
                    .sort((a, b) => this.ordenarFefo(a, b));
                  const unicos = Array.from(new Map(lotes.map((o) => [this.clave(o), o])).values());
                  this.recomendado.set(this.data.tipo === 'traslados' ? unicos[0] ?? null : null);
                  const filtro = typeof texto === 'string' ? texto.toLowerCase() : '';
                  return unicos.filter((o) =>
                    `${o.lote || 'Sin lote'} ${o.fechaVencimiento || ''}`
                      .toLowerCase()
                      .includes(filtro),
                  );
                }),
                catchError((e) => {
                  void mensajeError(e).then((m) => this.error.set(m));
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
      });
    if (this.data.productoId) this.cambiarProducto();
  }
  cambiarProducto() {
    this.form.patchValue({ texto: '', cantidad: '' });
    this.buscar();
  }
  buscar() {
    this.seleccion.set(null);
    this.saldo.set(null);
    this.opciones.set([]);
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
    const o = this.seleccion(),
      s = this.saldo(),
      v = this.form.getRawValue();
    if (this.cargando() || !o || !s || this.form.invalid) return;
    const error = this.data.agregar({
      productoId: v.productoId,
      lote: o.lote,
      fechaVencimiento: o.fechaVencimiento,
      fechaVencimientoOriginal: o.fechaVencimiento,
      unidadMedidaId: o.unidadMedidaId,
      unidad: s.unidad,
      cantidad: v.cantidad,
      disponible: s.inventarioDisponible,
      bodegaDestinoId: v.bodegaDestinoId,
    });
    if (error) {
      this.error.set(error);
      return;
    }
    this.form.reset();
    this.buscar();
    this.agregado.set(true);
    setTimeout(() => this.producto?.focus());
  }
}
