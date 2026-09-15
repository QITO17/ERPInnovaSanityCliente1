import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { finalize, Observable, Subscription } from 'rxjs';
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
} from './inventario.service';

const CANTIDAD = /^\d{1,12}(\.\d{1,3})?$/;
const CANTIDAD_POSITIVA =
  /^(?:0\.\d{0,2}[1-9]|0\.\d{0,1}[1-9]\d?|0\.[1-9]\d{0,2}|[1-9]\d{0,11}(?:\.\d{1,3})?)$/;
@Component({
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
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
  private service = inject(InventarioService);
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);
  readonly session = inject(SessionService);
  private trasladoPendiente: { firma: string; idempotencia: string } | null = null;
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
  readonly pagina = signal(1);
  readonly limite = signal(50);
  readonly informeTipo = signal<InformeTipo>('control-estadistico');
  private hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
  readonly filtros = this.fb.nonNullable.group({
    bodegaId: [''],
    productoId: [''],
    categoriaProductoId: [''],
    codigo: [''],
    estado: [''],
    fechaDesde: [this.hoy.slice(0, 8) + '01'],
    fechaHasta: [this.hoy],
  });
  readonly conteoForm = this.fb.group({
    id: [''],
    bodegaId: ['', Validators.required],
    nota: ['', [Validators.maxLength(2000)]],
    detalles: this.fb.array([]),
  });
  readonly trasladoForm = this.fb.group({
    bodegaId: ['', Validators.required],
    nota: ['', [Validators.maxLength(2000)]],
    detalles: this.fb.array([]),
  });
  get detallesConteo() {
    return this.conteoForm.controls.detalles as FormArray;
  }
  get detallesTraslado() {
    return this.trasladoForm.controls.detalles as FormArray;
  }
  ngOnInit() {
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
    if (v !== 'kardex' || this.filtros.controls.productoId.value) this.consultar();
  }
  filtrosActuales() {
    const f = this.filtros.getRawValue();
    if (this.vista() === 'existencias')
      return {
        bodegaId: f.bodegaId,
        productoId: f.productoId,
        categoriaProductoId: f.categoriaProductoId,
        codigo: f.codigo,
      };
    if (this.vista() === 'conteos') return { bodegaId: f.bodegaId, estado: f.estado };
    if (this.vista() === 'traslados') return { bodegaId: f.bodegaId };
    return {
      bodegaId: f.bodegaId,
      productoId: f.productoId,
      categoriaProductoId: f.categoriaProductoId,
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
        finalize(() => { if (version === this.consultaVersion) this.loading.set(false); }),
      )
      .subscribe({
        next: (r) => { if (version === this.consultaVersion) this.datos.set(r.data); },
        error: async (e) => { if (version === this.consultaVersion) this.error.set(await mensajeError(e)); },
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
      this.agregarConteo(row);
    }
  }
  nuevoConteo(agregar = true) {
    this.seleccionado.set(null);
    this.conteoForm.enable();
    this.conteoForm.reset({ id: '', bodegaId: '', nota: '' });
    this.detallesConteo.clear();
    if (agregar) this.agregarConteo();
  }
  agregarConteo(e?: Existencia) {
    if (this.detallesConteo.length >= 500) return;
    this.detallesConteo.push(
      this.fb.group({
        productoId: [e?.productoId ?? '', Validators.required],
        cantidadSistema: [e?.inventarioDisponible ?? null],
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
    return relacion?.nombre ?? this.catalogos().bodegas.find((b) => b.id === row.bodegaId)?.nombre ?? 'Bodega no disponible';
  }
  ajusteLinea(i: number) {
    const v = this.detallesConteo.at(i).value as any;
    if (v.cantidadSistema === null || v.cantidadSistema === undefined || v.cantidadContada === '') return null;
    return Number(v.cantidadContada) - Number(v.cantidadSistema);
  }
  sentidoAjuste(valor: number | null) { return valor === null ? 'Pendiente' : valor > 0 ? 'Generará entrada' : valor < 0 ? 'Generará salida' : 'Sin movimiento'; }
  actualizarSistema(i: number) {
    const linea = this.detallesConteo.at(i); const v:any=linea.value; const bodegaId=this.conteoForm.controls.bodegaId.value;
    linea.patchValue({unidad:this.unidadProducto(v.productoId),cantidadSistema:null},{emitEvent:false});
    if(!bodegaId||!v.productoId)return;
    this.service.existencias({bodegaId,productoId:v.productoId},1,200).subscribe({next:r=>{const fila=r.data.filas.find(x=>(x.lote??null)===(v.lote||null)&&(x.fechaVencimiento??null)===(v.fechaVencimiento||null));linea.patchValue({cantidadSistema:fila?.inventarioDisponible??'0',unidad:fila?.unidad??this.unidadProducto(v.productoId)},{emitEvent:false});},error:async e=>this.error.set(await mensajeError(e))});
  }
  cargarFormularioConteo(c: Conteo) {
    this.detallesConteo.clear();
    this.conteoForm.patchValue({id:c.id,bodegaId:c.bodegaId,nota:c.nota??''});
    c.detalles.forEach(d=>this.detallesConteo.push(this.fb.group({productoId:[d.productoId,Validators.required],cantidadSistema:[d.cantidadSistema],cantidadContada:[d.cantidadContada,[Validators.required,Validators.pattern(CANTIDAD)]],unidad:[this.unidadProducto(d.productoId)],lote:[d.lote],fechaVencimiento:[d.fechaVencimiento]})));
    if(c.estado==='BORRADOR')this.conteoForm.enable();else this.conteoForm.disable();
    this.conteoForm.controls.bodegaId.disable();
  }
  quitarConteo(i: number) {
    this.detallesConteo.removeAt(i);
  }
  claveConteo(d:any){return [d.productoId,d.lote||'',d.fechaVencimiento||''].join('|');}
  guardarConteo() {
    this.conteoForm.markAllAsTouched();
    if (this.conteoForm.invalid || !this.detallesConteo.length || this.saving()) return;
    const v = this.conteoForm.getRawValue();
    if(v.detalles.some((d:any,i:number)=>v.detalles.findIndex((x:any)=>this.claveConteo(x)===this.claveConteo(d))!==i)){this.error.set('Hay líneas repetidas para el mismo producto, lote y vencimiento.');return;}
    const body = {
      bodegaId: v.bodegaId,
      nota: v.nota,
      detalles: v.detalles.map(({ cantidadSistema, unidad, ...d }: any) => d),
    };
    this.saving.set(true);
    const req = v.id ? this.service.editarConteo(v.id, body) : this.service.crearConteo(body);
    req.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (r) => {
        this.seleccionado.set(r.data);
        this.stockConflict.set(false);
        this.cargarFormularioConteo(r.data);
        this.consultar();
      },
      error: async (e) => {
        this.stockConflict.set(e.status === 409);
        this.error.set(
          e.status === 409
            ? 'El stock cambió. Recargue existencias, revise o vuelva a contar y guarde de nuevo.'
            : await mensajeError(e),
        );
      },
    });
  }
  aplicar(c: Conteo) {
    const nota = (c.nota || '').trim();
    if (!nota) {
      this.error.set('La nota es obligatoria al aplicar el conteo.');
      return;
    }
    this.processing.set(true);this.service.aplicarConteo(c.id, nota).pipe(finalize(()=>this.processing.set(false))).subscribe({
      next: (r) => {
        this.seleccionado.set(r.data);
        this.cargarFormularioConteo(r.data);
        this.consultar();
      },
      error: async (e) => {
        this.stockConflict.set(e.status === 409);
        this.error.set(
          e.status === 409
            ? 'El stock cambió. Recargue existencias y vuelva a revisar el conteo.'
            : await mensajeError(e),
        );
      },
    });
  }
  anular(c: Conteo) {
    this.processing.set(true);this.service.anularConteo(c.id).pipe(finalize(()=>this.processing.set(false))).subscribe({
      next: (r) => {
        this.seleccionado.set(r.data);
        this.cargarFormularioConteo(r.data);
        this.consultar();
      },
      error: async (e) => this.error.set(await mensajeError(e)),
    });
  }
  nuevoTraslado() {
    this.seleccionado.set(null);
    this.trasladoForm.reset({ bodegaId: '', nota: '' });
    this.detallesTraslado.clear();
    this.agregarTraslado();
  }
  agregarTraslado() {
    if(this.detallesTraslado.length>=500)return;
    this.detallesTraslado.push(
      this.fb.group({
        productoId: ['', Validators.required],
        bodegaDestinoId: ['', Validators.required],
        cantidad: ['', [Validators.required, Validators.pattern(CANTIDAD_POSITIVA)]],
        disponible: [null as string|null],
        unidad: [''],
        lote: [null as string | null],
        fechaVencimiento: [null as string | null],
      }),
    );
  }
  actualizarDisponibleTraslado(i:number){const l=this.detallesTraslado.at(i);const v:any=l.value;const b=this.trasladoForm.controls.bodegaId.value;l.patchValue({unidad:this.unidadProducto(v.productoId),disponible:null},{emitEvent:false});if(!b||!v.productoId)return;this.service.existencias({bodegaId:b,productoId:v.productoId},1,200).subscribe({next:r=>{const f=r.data.filas.find(x=>(x.lote??null)===(v.lote||null)&&(x.fechaVencimiento??null)===(v.fechaVencimiento||null));l.patchValue({disponible:f?.inventarioDisponible??'0',unidad:f?.unidad??this.unidadProducto(v.productoId)},{emitEvent:false});}});}
  claveTraslado(d:any){return [d.productoId,d.bodegaDestinoId,d.lote||'',d.fechaVencimiento||''].join('|');}
  duplicadaTraslado(i:number){const ds:any[]=this.trasladoForm.getRawValue().detalles as any[];return ds.filter(d=>this.claveTraslado(d)===this.claveTraslado(ds[i])).length>1;}
  totalEnviado(i:number){const d:any=this.detallesTraslado.at(i).value;return (this.trasladoForm.getRawValue().detalles as any[]).filter(x=>x.productoId===d.productoId&&(x.lote||null)===(d.lote||null)&&(x.fechaVencimiento||null)===(d.fechaVencimiento||null)).reduce((s,x)=>s+Number(x.cantidad||0),0);}
  quitarTraslado(i: number) {
    this.detallesTraslado.removeAt(i);
  }
  guardarTraslado() {
    this.trasladoForm.markAllAsTouched();
    if (this.trasladoForm.invalid || !this.detallesTraslado.length || this.saving()) return;
    const v: any = this.trasladoForm.getRawValue();
    if (v.detalles.some((d: any) => d.bodegaDestinoId === v.bodegaId)) {
      this.error.set('La bodega de destino debe ser distinta del origen.');
      return;
    }
    if(v.detalles.some((_:any,i:number)=>this.duplicadaTraslado(i))){this.error.set('Hay líneas duplicadas para el mismo producto, destino, lote y vencimiento.');return;}
    const firma = JSON.stringify(v);
    if (!this.trasladoPendiente || this.trasladoPendiente.firma !== firma)
      this.trasladoPendiente = { firma, idempotencia: crypto.randomUUID() };
    const body = { bodegaId:v.bodegaId,nota:v.nota,idempotencia:this.trasladoPendiente.idempotencia,detalles:v.detalles.map(({disponible,unidad,...d}:any)=>d) };
    this.saving.set(true);
    this.service
      .crearTraslado(body)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (r) => {
          this.trasladoPendiente = null;
          this.seleccionado.set(r.data);
          this.trasladoForm.reset({bodegaId:'',nota:''});this.detallesTraslado.clear();
          this.consultar();
        },
        error: async (e) => this.error.set(await mensajeError(e)),
      });
  }
  abrirConteo(c: Conteo) {
    this.service
      .conteo(c.id)
      .subscribe({
        next: (r) => { this.seleccionado.set(r.data); this.cargarFormularioConteo(r.data); },
        error: async (e) => this.error.set(await mensajeError(e)),
      });
  }
  recargarConteo(){const c=this.seleccionado();if(!c||!('estado' in c))return;this.service.conteo(c.id).subscribe({next:r=>{this.cargarFormularioConteo(r.data);this.seleccionado.set(null);this.detallesConteo.controls.forEach((_,i)=>this.actualizarSistema(i));this.stockConflict.set(false);this.error.set('Existencias recargadas. Revise las cantidades y guarde nuevamente el borrador.');},error:async e=>this.error.set(await mensajeError(e))});}
  abrirMovimiento(id:string){this.service.movimiento(id).subscribe({next:r=>this.movimientoSeleccionado.set(r.data),error:async e=>this.error.set(await mensajeError(e))});}
  abrirOrigen(origen:string,operacionId:string|null){if(!operacionId)return;if(origen==='AJUSTE_CONTEO')this.service.conteo(operacionId).subscribe({next:r=>{this.seleccionado.set(r.data);this.cargarFormularioConteo(r.data);},error:async e=>this.error.set(await mensajeError(e))});if(origen==='TRASLADO')this.service.traslado(operacionId).subscribe({next:r=>this.seleccionado.set(r.data),error:async e=>this.error.set(await mensajeError(e))});}
  abrirTraslado(t: Traslado) {
    this.service
      .traslado(t.id)
      .subscribe({
        next: (r) => this.seleccionado.set(r.data),
        error: async (e) => this.error.set(await mensajeErrorExportacion(e)),
      });
  }
  informeColumnas(){return this.informeTipo()==='control-estadistico'?[['codigo','Código'],['nombre','Producto'],['descripcion','Descripción'],['categoria','Categoría'],['clasificacion','Clasificación'],['unidad','Unidad'],['frecuencia','Frecuencia'],['inventarioDisponible','Disponible'],['movimientosSinSentido','Sin clasificar'],['entradas','Entradas'],['salidas','Salidas'],['movimientoNeto','Movimiento neto'],['promedioMensual','Promedio mensual'],['stockSeguridad','Stock seguridad']]:[['fecha','Fecha'],['numeroDocumento','Documento'],['tipoDocumento','Tipo'],['codigo','Código'],['nombre','Producto'],['bodega','Bodega'],['unidad','Unidad'],['lote','Lote'],['origen','Origen'],['entradas','Entradas'],['salidas','Salidas'],['saldo','Saldo']];}
  valorInforme(row:any,key:string){if(row[key]===null&&(key==='inventarioDisponible'||key==='saldo'))return 'Pendiente de clasificación';return this.mostrar(row[key]);}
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
