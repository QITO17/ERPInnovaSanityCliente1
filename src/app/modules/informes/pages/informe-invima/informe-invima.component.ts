import { KeyValuePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, of, switchMap } from 'rxjs';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { InformesService, RegistroTrazabilidad } from '../../services/informes.service';

interface PaginaLotes { filas: RegistroTrazabilidad[]; total: number; pagina: number; limite: number; }
interface SeleccionLote { lote: string; productoId?: string; ordenProduccionId?: string; }
interface SeccionInforme { clave: string; titulo: string; valor: unknown; }

@Component({
  selector: 'app-informe-invima', standalone: true,
  imports: [KeyValuePipe, ReactiveFormsModule, AppHeader, MatButtonModule, MatExpansionModule,
    MatAutocompleteModule, MatFormFieldModule, MatIconModule, MatInputModule, MatPaginatorModule, MatProgressSpinnerModule],
  templateUrl: './informe-invima.component.html', styleUrl: './informe-invima.component.scss',
})
export class InformeInvimaComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly informes = inject(InformesService);
  private readonly destroyRef = inject(DestroyRef);
  readonly hoy = fechaLocal(new Date());
  readonly cargandoLotes = signal(false);
  readonly cargandoDetalle = signal(false);
  readonly descargando = signal(false);
  readonly error = signal('');
  readonly pagina = signal<PaginaLotes>({ filas: [], total: 0, pagina: 1, limite: 10 });
  readonly seleccionado = signal<SeleccionLote | null>(null);
  readonly detalle = signal<RegistroTrazabilidad | null>(null);
  readonly sugerenciasLote = signal<string[]>([]);
  readonly sugerenciasProducto = signal<string[]>([]);
  readonly sugerenciasOrden = signal<string[]>([]);
  readonly sugerenciasEstado = signal<string[]>([]);
  readonly tipoConsulta = signal<'productoTerminado' | 'materiaPrima'>('productoTerminado');
  readonly consultaInversa = this.fb.nonNullable.group({
    productoId: ['', Validators.required],
    lote: ['', Validators.required],
  });
  readonly filtros = this.fb.nonNullable.group({
    fechaDesde: [primerDiaDelMes(), Validators.required], fechaHasta: [this.hoy, Validators.required],
    lote: [''], productoId: [''], ordenProduccionId: [''], estadoOrden: [''],
  });

  ngOnInit(): void {
    this.configurarAutocompletado('lote', this.sugerenciasLote);
    this.configurarAutocompletado('productoId', this.sugerenciasProducto);
    this.configurarAutocompletado('ordenProduccionId', this.sugerenciasOrden);
    this.configurarAutocompletado('estadoOrden', this.sugerenciasEstado);
    this.buscar();
  }

  buscar(pagina = 1, limite = this.pagina().limite): void {
    this.error.set(''); this.filtros.markAllAsTouched();
    if (!this.fechasValidas()) return;
    this.cargandoLotes.set(true);
    this.informes.buscarLotes({ ...this.filtros.getRawValue(), pagina, limite })
      .pipe(finalize(() => this.cargandoLotes.set(false))).subscribe({
        next: (response) => {
          this.pagina.set(normalizarPagina(response, pagina, limite));
          this.seleccionado.set(null); this.detalle.set(null);
        },
        error: async (response) => this.error.set(await mensajeError(response)),
      });
  }
  paginar(event: PageEvent): void { this.buscar(event.pageIndex + 1, event.pageSize); }

  seleccionar(registro: RegistroTrazabilidad): void {
    const seleccion = extraerSeleccion(registro);
    if (!seleccion) { this.error.set('El registro seleccionado no contiene un número de lote válido.'); return; }
    this.error.set(''); this.seleccionado.set(seleccion); this.detalle.set(null); this.cargandoDetalle.set(true);
    this.informes.consultarLote(seleccion.lote, seleccion.productoId, seleccion.ordenProduccionId)
      .pipe(finalize(() => this.cargandoDetalle.set(false))).subscribe({
        next: (response) => this.detalle.set(extraerData(response)),
        error: async (response) => this.error.set(await mensajeError(response)),
      });
  }

  descargar(): void {
    const seleccion = this.seleccionado(); if (!seleccion) return;
    this.error.set(''); this.descargando.set(true);
    this.informes.descargarPdf(seleccion.lote, seleccion.productoId, seleccion.ordenProduccionId)
      .pipe(finalize(() => this.descargando.set(false))).subscribe({
        next: (response) => {
          if (!response.body) { this.error.set('El servidor no devolvió el archivo PDF.'); return; }
          const url = URL.createObjectURL(response.body); const enlace = document.createElement('a');
          enlace.href = url; enlace.download = nombreArchivo(response.headers.get('content-disposition'), seleccion.lote);
          enlace.click(); setTimeout(() => URL.revokeObjectURL(url), 0);
        },
        error: async (response) => this.error.set(await mensajeError(response)),
      });
  }

  cambiarTipo(tipo: 'productoTerminado' | 'materiaPrima'): void {
    this.tipoConsulta.set(tipo);
    this.error.set('');
    this.detalle.set(null);
    this.seleccionado.set(null);
  }

  consultarInversa(): void {
    this.error.set('');
    this.consultaInversa.markAllAsTouched();
    if (this.consultaInversa.invalid) {
      this.error.set('Ingrese el producto y el lote de materia prima.');
      return;
    }
    const { productoId, lote } = this.consultaInversa.getRawValue();
    this.cargandoDetalle.set(true);
    this.detalle.set(null);
    this.informes.consultarMateriaPrima(productoId.trim(), lote.trim())
      .pipe(finalize(() => this.cargandoDetalle.set(false)))
      .subscribe({
        next: (response) => {
          this.seleccionado.set({ productoId: productoId.trim(), lote: lote.trim() });
          this.detalle.set(extraerData(response));
        },
        error: async (response) => this.error.set(await mensajeError(response)),
      });
  }

  limpiar(): void {
    this.filtros.reset({ fechaDesde: primerDiaDelMes(), fechaHasta: this.hoy, lote: '', productoId: '', ordenProduccionId: '', estadoOrden: '' });
    this.buscar(1);
  }
  columnas(): string[] {
    const primera = this.pagina().filas[0]; if (!primera) return [];
    const preferidas = ['lote', 'producto', 'ordenProduccion', 'estadoOrden', 'fecha', 'cantidad'];
    const primitivas = Object.keys(primera).filter((key) => esPrimitivo(primera[key]) && !key.toLowerCase().endsWith('id'));
    return [...preferidas.filter((key) => primitivas.includes(key)), ...primitivas.filter((key) => !preferidas.includes(key))].slice(0, 6);
  }
  secciones(): SeccionInforme[] {
    const detalle = this.detalle(); if (!detalle) return [];
    const primitivas = Object.fromEntries(Object.entries(detalle).filter(([, value]) => esPrimitivo(value)));
    const secciones = Object.entries(detalle).filter(([, value]) => !esPrimitivo(value))
      .map(([clave, valor]) => ({ clave, titulo: tituloSeccion(clave), valor }))
      .sort((a, b) => ordenSeccion(a.clave) - ordenSeccion(b.clave));
    return Object.keys(primitivas).length ? [{ clave: 'identificacion', titulo: 'Identificación', valor: primitivas }, ...secciones] : secciones;
  }
  clavesTabla(valor: unknown): string[] {
    if (!Array.isArray(valor)) return [];
    return [...new Set(valor.filter(esRegistro).flatMap((item) => Object.keys(item)))].slice(0, 8);
  }
  etiqueta = etiqueta; esArreglo = Array.isArray; esRegistro = esRegistro; esPrimitivo = esPrimitivo; estadoClase = estadoClase;
  mostrar(valor: unknown): string {
    if (valor === null || valor === undefined || valor === '') return 'Sin información';
    if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
    return String(valor);
  }
  mostrarRelacionado(valor: unknown): string {
    if (Array.isArray(valor)) return valor.length ? valor.map((item) => this.mostrarRelacionado(item)).join(' | ') : 'Sin registros';
    if (esRegistro(valor)) {
      return Object.entries(valor).map(([key, item]) => `${etiqueta(key)}: ${esPrimitivo(item) ? this.mostrar(item) : this.mostrarRelacionado(item)}`).join(' · ');
    }
    return this.mostrar(valor);
  }
  esHaciaAdelante(clave: string): boolean { return clave === 'trazabilidadHaciaAdelante'; }
  trackRow(index: number, row: RegistroTrazabilidad): string | number {
    return `${row['lote'] ?? index}-${row['productoId'] ?? ''}-${row['ordenProduccionId'] ?? ''}`;
  }
  private configurarAutocompletado(
    campo: 'lote' | 'productoId' | 'ordenProduccionId' | 'estadoOrden',
    destino: { set(value: string[]): void },
  ): void {
    this.filtros.controls[campo].valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap((termino) => {
        const valor = termino.trim();
        if (valor.length < 2) return of([] as string[]);
        const { fechaDesde, fechaHasta } = this.filtros.getRawValue();
        return this.informes.buscarLotes({
          fechaDesde, fechaHasta, [campo]: valor, pagina: 1, limite: 10,
        }).pipe(
          map((response) => valoresUnicos(normalizarPagina(response, 1, 10).filas, campo)),
          catchError(() => of([] as string[])),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((valores) => destino.set(valores));
  }
  private fechasValidas(): boolean {
    if (this.filtros.invalid) { this.error.set('Seleccione las fechas inicial y final.'); return false; }
    const { fechaDesde, fechaHasta } = this.filtros.getRawValue();
    if (fechaDesde > fechaHasta) { this.error.set('La fecha inicial no puede ser posterior a la fecha final.'); return false; }
    return true;
  }
}

function normalizarPagina(response: unknown, pagina: number, limite: number): PaginaLotes {
  const data = extraerData(response);
  if (Array.isArray(data)) return { filas: data.filter(esRegistro), total: data.length, pagina, limite };
  const filas = Array.isArray(data['filas']) ? data['filas'].filter(esRegistro) : [];
  return { filas, total: numero(data['total'], filas.length), pagina: numero(data['pagina'], pagina), limite: numero(data['limite'], limite) };
}
function extraerData(response: unknown): RegistroTrazabilidad {
  if (!esRegistro(response)) return {};
  return esRegistro(response['data']) ? response['data'] : response;
}
function extraerSeleccion(registro: RegistroTrazabilidad): SeleccionLote | null {
  const lote = registro['lote']; if (typeof lote !== 'string' && typeof lote !== 'number') return null;
  return { lote: String(lote), productoId: valorOpcional(registro['productoId']), ordenProduccionId: valorOpcional(registro['ordenProduccionId']) };
}
function valoresUnicos(filas: RegistroTrazabilidad[], campo: string): string[] {
  return [...new Set(filas.map((fila) => valorOpcional(fila[campo])).filter((valor): valor is string => Boolean(valor)))];
}
function esRegistro(value: unknown): value is RegistroTrazabilidad { return typeof value === 'object' && value !== null && !Array.isArray(value); }
function esPrimitivo(value: unknown): boolean { return value === null || ['string', 'number', 'boolean'].includes(typeof value); }
function valorOpcional(value: unknown): string | undefined { return typeof value === 'string' || typeof value === 'number' ? String(value) : undefined; }
function numero(value: unknown, fallback: number): number { const parsed = Number(value); return Number.isFinite(parsed) ? parsed : fallback; }
function etiqueta(key: string): string {
  const text = key.replace(/([a-záéíóú])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
function tituloSeccion(key: string): string {
  return key === 'trazabilidadHaciaAdelante' ? 'Trazabilidad hacia adelante' : etiqueta(key);
}
function ordenSeccion(key: string): number {
  const orden = ['identificacion', 'trazabilidadHaciaAtras', 'trazabilidadInterna', 'trazabilidadHaciaAdelante'];
  const indice = orden.indexOf(key);
  return indice === -1 ? orden.length : indice;
}
function estadoClase(value: unknown): string {
  const estado = String(value ?? '').toUpperCase();
  if (estado.includes('ENTREGA') || estado.includes('COMERCIAL') || estado.includes('DESPACH')) return 'commercial';
  if (estado.includes('TRASLADO') || estado.includes('TRANSFERENCIA')) return 'transfer';
  if (estado.includes('OTRO_MOVIMIENTO') || estado === 'OTRO') return 'other';
  if (estado.includes('NO_CONFORME') || estado.includes('INCUMPLE') || estado.includes('RECHAZ')) return 'danger';
  if (estado.includes('CONFORME') || estado.includes('CUMPLE') || estado.includes('APROB')) return 'success';
  if (estado.includes('PENDIENTE') || estado.includes('PROCESO')) return 'warning';
  return '';
}
function primerDiaDelMes(): string { const fecha = new Date(); return fechaLocal(new Date(fecha.getFullYear(), fecha.getMonth(), 1)); }
function fechaLocal(fecha: Date): string { return [fecha.getFullYear(), String(fecha.getMonth() + 1).padStart(2, '0'), String(fecha.getDate()).padStart(2, '0')].join('-'); }
function nombreArchivo(disposition: string | null, lote: string): string {
  const encoded = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1]; const simple = disposition?.match(/filename="?([^";]+)"?/i)?.[1];
  return (encoded ? decodeURIComponent(encoded) : simple)?.trim() || `informe-invima-${lote}.pdf`;
}
async function mensajeError(response: { error?: unknown; status?: number }): Promise<string> {
  let body = response.error;
  if (body instanceof Blob) { try { body = JSON.parse(await body.text()); } catch { body = null; } }
  const backend = esRegistro(body) && typeof body['message'] === 'string' ? body['message'] : '';
  if (backend) return backend;
  const mensajes: Record<number, string> = { 401: 'La sesión expiró. Ingrese nuevamente.', 403: 'No tiene permiso para consultar este informe.',
    404: 'No se encontró información para el lote seleccionado.', 409: 'El informe no puede generarse en el estado actual.',
    422: 'Revise los filtros enviados; algunos datos no son válidos.' };
  return mensajes[response.status ?? 0] ?? 'No fue posible completar la consulta de trazabilidad.';
}
