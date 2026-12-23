import { MaestroEncabezado } from '../../maestros/shared/maestro-encabezado';
import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { Subject, catchError, debounceTime, map, of, switchMap } from 'rxjs';
import { SessionService } from '../../../core/auth/session.service';
import { TrazabilidadService } from './trazabilidad.service';
import { ReportesDescargaService } from '../shared/reportes-descarga.service';
import {
  BLOQUES,
  Criterios,
  ETIQUETAS,
  Fila,
  PaginaBloque,
  Sugerencia,
  TipoBusqueda,
} from './trazabilidad.models';

interface EstadoBloque extends PaginaBloque {
  abierto: boolean;
  cargando: boolean;
  cargado: boolean;
  error: string;
}

@Component({
  selector: 'app-trazabilidad',
  standalone: true,
  imports: [
    MaestroEncabezado,
    CommonModule,
    FormsModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './trazabilidad.component.html',
  styleUrl: './trazabilidad.component.scss',
})
export class TrazabilidadComponent {
  private readonly api = inject(TrazabilidadService);
  private readonly descarga = inject(ReportesDescargaService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly session = inject(SessionService);
  readonly tipos: { valor: TipoBusqueda; nombre: string; ejemplo: string }[] = [
    { valor: 'pedido', nombre: 'Pedido', ejemplo: 'PED-000001' },
    { valor: 'despacho', nombre: 'Despacho', ejemplo: 'SA-000001' },
    { valor: 'ot', nombre: 'Orden de producción o semielaborados (OP/OS)', ejemplo: 'OP-000001' },
    { valor: 'pt', nombre: 'Producto terminado + lote', ejemplo: 'Código de producto' },
    { valor: 'mp', nombre: 'Materia prima o SE + lote', ejemplo: 'Código de producto' },
    { valor: 'recepcion', nombre: 'Recepción', ejemplo: 'REC-000001' },
  ];
  readonly definiciones = BLOQUES;
  readonly origen = signal<Fila | null>(null);
  readonly cargando = signal(false);
  readonly exportando = signal(false);
  readonly error = signal('');
  readonly estados = signal<Record<string, EstadoBloque>>({});
  readonly sugerencias = signal<Record<string, Sugerencia[]>>({});
  readonly campoCargando = signal<string | null>(null);
  readonly historial = signal<{ criterios: Criterios; titulo: string }[]>([]);
  formulario: Criterios = { tipo: 'pedido', valor: '', producto: '', lote: '' };
  private actual: Criterios | null = null;
  private secuencia = 0;
  private readonly autocompletar = new Subject<{
    campo: string;
    texto: string;
    tipo: TipoBusqueda;
    producto: string;
  }>();

  constructor() {
    this.autocompletar
      .pipe(
        debounceTime(250),
        switchMap((peticion) =>
          this.api.buscar(peticion.tipo, peticion.texto, peticion.producto).pipe(
            map((respuesta) => ({ peticion, opciones: respuesta.data })),
            catchError(() => of({ peticion, opciones: [] as Sugerencia[] })),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ peticion, opciones }) => {
        if (
          peticion.tipo === this.formulario.tipo &&
          peticion.texto === this.formulario[peticion.campo as 'valor' | 'producto' | 'lote'] &&
          (peticion.campo !== 'lote' || peticion.producto === this.formulario.producto)
        ) {
          this.sugerencias.update((prev) => ({ ...prev, [peticion.campo]: opciones }));
          if (this.campoCargando() === peticion.campo) this.campoCargando.set(null);
        }
      });

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const tipo = params.get('tipo') as TipoBusqueda;
      if (!this.tipos.some((t) => t.valor === tipo)) return;
      this.formulario = {
        tipo,
        valor: params.get('valor') || '',
        producto: params.get('producto') || '',
        lote: params.get('lote') || '',
      };
      this.consultar({ ...this.formulario });
    });
  }

  get esLote(): boolean {
    return ['pt', 'mp'].includes(this.formulario.tipo);
  }

  get ejemplo(): string {
    return this.tipos.find((tipo) => tipo.valor === this.formulario.tipo)?.ejemplo || '';
  }

  cambiarTipo(): void {
    this.formulario = { tipo: this.formulario.tipo, valor: '', producto: '', lote: '' };
    this.sugerencias.set({});
    this.campoCargando.set(null);
  }

  sugerir(campo: 'valor' | 'producto' | 'lote', texto: string, cambio = false): void {
    if (campo === 'producto' && cambio) {
      this.formulario.lote = '';
      this.sugerencias.update((prev) => ({ ...prev, lote: [] }));
    }
    this.campoCargando.set(campo);
    this.autocompletar.next({
      campo,
      texto,
      tipo: this.formulario.tipo,
      producto: campo === 'lote' ? this.formulario.producto : '',
    });
  }

  buscar(): void {
    const criterios = {
      ...this.formulario,
      valor: this.formulario.valor.trim(),
      producto: this.formulario.producto.trim(),
      lote: this.formulario.lote.trim(),
    };
    if (this.esLote ? !criterios.producto || !criterios.lote : !criterios.valor) {
      void Swal.fire({
        icon: 'warning',
        title: 'Completa los criterios de búsqueda',
        text: this.esLote
          ? 'Indica el producto y el lote que quieres investigar.'
          : 'Indica el número del documento que quieres investigar.',
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#2f7075',
      });
      return;
    }
    this.navegar(criterios);
  }

  private navegar(criterios: Criterios): void {
    if (this.actual && this.origen()) {
      const anterior = {
        criterios: this.actual,
        titulo:
          String(this.origen()?.['codigo'] || this.actual.producto) +
          (this.actual.lote ? ` · ${this.actual.lote}` : ''),
      };
      this.historial.update((prev) =>
        [
          ...prev.filter((p) => JSON.stringify(p.criterios) !== JSON.stringify(anterior.criterios)),
          anterior,
        ].slice(-12),
      );
    }
    if (JSON.stringify(criterios) === JSON.stringify(this.actual)) {
      this.consultar(criterios);
    } else {
      void this.router.navigate([], { relativeTo: this.route, queryParams: criterios });
    }
  }

  restaurar(criterios: Criterios): void {
    this.navegar(criterios);
  }

  private consultar(criterios: Criterios): void {
    const secuencia = ++this.secuencia;
    this.actual = criterios;
    this.formulario = { ...criterios };
    this.cargando.set(true);
    this.error.set('');
    this.origen.set(null);
    this.estados.set({});
    this.api
      .consultar(criterios)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (respuesta) => {
          if (secuencia !== this.secuencia) return;
          this.cargando.set(false);
          this.origen.set(respuesta.data.origen);
          this.abrir('cronologia');
        },
        error: (error) => {
          if (secuencia !== this.secuencia) return;
          this.cargando.set(false);
          this.error.set(
            error.error?.message || 'No fue posible consultar la trazabilidad. Intente nuevamente.',
          );
          this.mostrarError(error, 'No se pudo consultar la trazabilidad');
        },
      });
  }

  abrir(id: string): void {
    const estado = this.estados()[id];
    this.estados.update((prev) => ({
      ...prev,
      [id]: {
        ...(estado || {
          filas: [],
          pagina: 0,
          hayMas: false,
          cargando: false,
          cargado: false,
          error: '',
        }),
        abierto: !estado?.abierto,
      },
    }));
    if (this.estados()[id].abierto && !estado?.cargado && !estado?.cargando)
      this.cargarBloque(id, 1);
  }

  cargarBloque(id: string, pagina: number): void {
    if (!this.actual || this.estados()[id]?.cargando) return;
    const secuencia = this.secuencia;
    this.actualizarEstado(id, { cargando: true, error: '' });
    this.api
      .consultar(this.actual, id, pagina)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (respuesta) => {
          if (secuencia !== this.secuencia) return;
          const bloque = respuesta.data[id] as PaginaBloque;
          this.actualizarEstado(id, { ...bloque, cargando: false, cargado: true });
        },
        error: (error) => {
          if (secuencia !== this.secuencia) return;
          this.actualizarEstado(id, {
            cargando: false,
            error: error.error?.message || 'No fue posible cargar este bloque.',
          });
          this.mostrarError(error, 'No se pudo cargar el bloque');
        },
      });
  }

  private actualizarEstado(id: string, cambios: Partial<EstadoBloque>): void {
    this.estados.update((prev) => ({ ...prev, [id]: { ...prev[id], ...cambios } }));
  }

  reintentar(): void {
    if (this.actual && !this.cargando()) this.consultar(this.actual);
  }

  private mostrarError(error: unknown, titulo: string): void {
    const respuesta = error as { status?: number; error?: { message?: string } };
    void Swal.fire({
      title: respuesta.status === 404 ? 'Sin resultados' : titulo,
      text: respuesta.error?.message || 'Inténtalo nuevamente.',
      icon:
        respuesta.status === 404
          ? 'info'
          : respuesta.status === 403 || respuesta.status === 422
            ? 'warning'
            : 'error',
      confirmButtonText: 'Aceptar',
      confirmButtonColor: '#2f7075',
    });
  }

  etiqueta(campo: string): string {
    return ETIQUETAS[campo] || campo.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase());
  }

  valor(fila: Fila, campo: string): string {
    const valor = fila[campo];
    if (valor === null || valor === undefined || valor === '') return 'Sin información relacionada';
    if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
    if (campo === 'fecha' || campo.startsWith('fecha_')) {
      const texto = String(valor);
      const fecha = new Date(texto.length === 10 ? `${texto}T12:00:00` : texto);
      if (!Number.isNaN(fecha.getTime()))
        return fecha.toLocaleString(
          'es-CO',
          texto.length === 10
            ? { dateStyle: 'medium' }
            : { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' },
        );
    }
    return String(valor);
  }

  relacion(fila: Fila, campo: string): Criterios | null {
    const valor = String(fila[campo] || '');
    if (!valor) return null;
    const tipos: Record<string, TipoBusqueda> = {
      ot: 'ot',
      pedido: 'pedido',
      recepcion: 'recepcion',
      despacho: 'despacho',
    };
    if (tipos[campo]) return { tipo: tipos[campo], valor, producto: '', lote: '' };
    if (campo === 'lote' && fila['producto_codigo']) {
      return { tipo: 'mp', valor: '', producto: String(fila['producto_codigo']), lote: valor };
    }
    return null;
  }

  investigar(criterios: Criterios, bloque: string): void {
    // El tipo del producto se conoce por el bloque de origen; no se deduce del lote.
    if (criterios.lote) {
      if (['produccion', 'parciales', 'despachos'].includes(bloque))
        criterios = { ...criterios, tipo: 'pt' };
      else if (bloque === 'materiasPrimas') criterios = { ...criterios, tipo: 'mp' };
      else return;
    }
    this.navegar(criterios);
  }

  puedeInvestigarLote(bloque: string): boolean {
    return ['produccion', 'parciales', 'despachos', 'materiasPrimas'].includes(bloque);
  }

  abrirCalidad(fila: Fila): void {
    const url = this.router.serializeUrl(
      this.router.createUrlTree(['/calidad/inspecciones', fila['id']]),
    );
    window.open(url, '_blank', 'noopener');
  }

  async exportarPdf(): Promise<void> {
    if (!this.actual || !this.origen() || this.exportando() || this.cargando()) return;
    const criterios = { ...this.actual };
    const nombre = (criterios.valor || `${criterios.producto}_${criterios.lote}`).replace(
      /[^a-zA-Z0-9_-]/g,
      '_',
    );
    this.exportando.set(true);
    try {
      await this.descarga.descargar(
        'trazabilidad-producto',
        criterios,
        `Trazabilidad_Producto_${nombre}.pdf`,
      );
    } finally {
      this.exportando.set(false);
    }
  }
}
