import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { EMPTY, expand, reduce } from 'rxjs';
import { API_CONFIG } from '../../core/config/api.config';
import { ApiResponse } from '../../core/interfaces/api-response.interface';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../core/interceptors/error.interceptor';

export type Vista = 'existencias' | 'conteos' | 'traslados' | 'kardex' | 'informes';
export type InformeTipo = 'control-estadistico' | 'movimientos';
export interface Catalogo {
  id: string;
  nombre: string;
  codigo?: string;
  tipoProducto?: 'MP' | 'PT' | 'INSUMO' | 'EMPAQUE' | 'SE';
  estado?: boolean;
  categoriaProductoId?: string;
  unidadMedidaId?: string;
  familiaMpCarnicaId?: string | null;
  familiaMpCarnica?: { id: string; nombre: string } | null;
  requiereLote?: boolean;
  requiereFechaVencimiento?: boolean;
}
export interface Catalogos {
  productos: Catalogo[];
  bodegas: Catalogo[];
  categorias: Catalogo[];
  unidades: Catalogo[];
  capacidades?: { filtroTipoProducto: boolean };
}
export interface Pagina<T> {
  filas: T[];
  total: number;
  pagina: number;
  limite: number;
  metadata?: Record<string, unknown>;
}
export type EstadoStock =
  'AGOTADO' | 'CRITICO' | 'BAJO' | 'NORMAL' | 'SIN_CONFIGURAR' | 'INDETERMINADO';
export interface ResumenAlertasStock {
  agotados: number;
  criticos: number;
  bajos: number;
  normales: number;
  sinConfigurar: number;
  indeterminados: number;
}
export interface ConfiguracionStock {
  id?: string;
  productoId: string;
  bodegaId: string;
  stockMinimo: string;
  puntoReorden: string;
  stockMaximo: string | null;
  activo: boolean;
}
export interface Existencia {
  productoId: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  categoriaProductoId: string;
  bodegaId: string;
  bodega: string;
  bodegaActiva: boolean;
  productoActivo: boolean;
  unidadMedidaId: string;
  unidad: string;
  lote: string | null;
  fechaVencimiento: string | null;
  saldoConocido: string;
  movimientosSinSentido: number;
  inventarioDisponible: string | null;
  inventarioFisico?: string | null;
  stockMinimo: string | null;
  puntoReorden: string | null;
  stockMaximo: string | null;
  estadoStock: EstadoStock;
  cantidadSugerida: string | null;
  familiaMpCarnicaId?: string | null;
  familiaMpCarnica?: { id: string; nombre: string } | null;
  inventarioDisponibleFamilia?: string | null;
  estadoStockFamilia?: EstadoStock;
  stockMinimoFamilia?: string | null;
  puntoReordenFamilia?: string | null;
  cantidadSugeridaFamilia?: string | null;
  estadoLote?: EstadoDisponibilidadLote;
  bloqueoActivo?: BloqueoLote | null;
}
export type EstadoDisponibilidadLote = 'DISPONIBLE' | 'CONGELADO';
export interface UsuarioAuditoria {
  usuario?: string;
  id: string;
  nombre?: string;
  correo?: string;
}
export interface BloqueoLote {
  id: string;
  productoId: string;
  bodegaId: string;
  unidadMedidaId: string;
  lote: string | null;
  fechaVencimiento: string | null;
  estado: EstadoDisponibilidadLote;
  notaCongelacion: string;
  congeladoPorId: string;
  congeladoPor?: UsuarioAuditoria | null;
  congeladoEn: string;
  notaLiberacion?: string | null;
  liberadoPorId?: string | null;
  liberadoPor?: UsuarioAuditoria | null;
  liberadoEn?: string | null;
}
export interface CongelarLoteBody {
  productoId: string;
  bodegaId: string;
  unidadMedidaId: string;
  lote: string | null;
  fechaVencimiento: string | null;
  nota: string;
}
export interface ConteoDetalle {
  productoId: string;
  unidadMedidaId: string;
  lote: string | null;
  fechaVencimiento: string | null;
  cantidadSistema: string | null;
  cantidadContada: string;
  cantidad: string;
  diferencia?: string;
  producto: Catalogo;
}
export interface Documento {
  id: string;
  numeroDocumento: string;
  tipoDocumento: string;
}
export interface Conteo {
  id: string;
  tipo: string;
  estado: 'BORRADOR' | 'APLICADO' | 'ANULADO';
  bodegaId: string;
  usuarioId: string;
  nota: string | null;
  aplicadoPor: string | null;
  usuarioAplicacion?: UsuarioAuditoria | null;
  aplicadoEn: string | null;
  createdAt: string;
  updatedAt: string;
  bodega: Catalogo;
  detalles: ConteoDetalle[];
  documentos: Documento[];
}
export interface Traslado {
  id: string;
  operacionId?: string;
  bodegaId: string;
  nota: string | null;
  createdAt: string;
  bodega?: Catalogo;
  detalles: Array<Record<string, unknown>>;
  documentos: Documento[];
}
export interface KardexSaldo {
  bodegaId: string;
  bodega: string;
  unidadMedidaId: string;
  unidad: string;
  saldoInicial: string | null;
  saldoFinal: string | null;
  entradas: string | null;
  salidas: string | null;
  movimientosSinSentido: number;
}
export interface KardexFila {
  detalleId: string;
  movimientoInventarioId: string;
  operacionId: string | null;
  fecha: string;
  tipoDocumento: string;
  numeroDocumento: string;
  bodegaId: string;
  bodega: string;
  productoId: string;
  codigo: string;
  nombre: string;
  unidadMedidaId: string;
  unidad: string;
  lote: string | null;
  fechaVencimiento: string | null;
  origen: string;
  nota: string | null;
  cantidad: string;
  sentido: string | null;
  entradas: string | null;
  salidas: string | null;
  saldo: string | null;
}
export interface Kardex extends Pagina<KardexFila> {
  saldos: KardexSaldo[];
}
export interface Movimiento {
  [key: string]: unknown;
  id: string;
  numeroDocumento: string;
  tipoDocumento: string;
  fecha: string;
  bodega: Catalogo | null;
  detalles: Array<{
    [key: string]: unknown;
    producto: Catalogo;
    unidadMedida: Catalogo;
    cantidad: string;
  }>;
}
export type Filtros = Record<string, string | boolean | undefined>;

function params(
  values: Record<string, unknown>,
  pagina?: number,
  limite?: number,
  formato?: string,
) {
  let p = new HttpParams();
  Object.entries(values).forEach(([k, v]) => {
    if (v !== null && v !== undefined && String(v).trim() !== '') p = p.set(k, String(v).trim());
  });
  if (pagina) p = p.set('pagina', pagina);
  if (limite) p = p.set('limite', limite);
  if (formato) p = p.set('formato', formato);
  return p;
}

@Injectable({ providedIn: 'root' })
export class InventarioService {
  existenciasCompletas(bodegaId: string, productoId: string) {
    return this.existencias({ bodegaId, productoId, soloConSaldo: false }, 1, 200).pipe(
      expand((r) =>
        r.data.pagina * r.data.limite < r.data.total
          ? this.existencias({ bodegaId, productoId, soloConSaldo: false }, r.data.pagina + 1, 200)
          : EMPTY,
      ),
      reduce((all: Existencia[], r) => all.concat(r.data.filas), []),
    );
  }
  private http = inject(HttpClient);
  private url = API_CONFIG.BASE_URL + '/inventario';
  private context() {
    return new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true);
  }
  catalogos() {
    return this.http.get<ApiResponse<Catalogos>>(this.url + '/catalogos', {
      context: this.context(),
    });
  }
  existencias(f: Filtros, p: number, l: number) {
    return this.http.get<ApiResponse<Pagina<Existencia>>>(this.url + '/existencias', {
      params: params(f, p, l),
      context: this.context(),
    });
  }
  congelarLote(body: CongelarLoteBody) {
    return this.http.post<ApiResponse<BloqueoLote>>(this.url + '/bloqueos-lotes', body, {
      context: this.context(),
    });
  }
  liberarLote(bloqueoId: string, nota: string) {
    return this.http.post<ApiResponse<BloqueoLote>>(
      `${this.url}/bloqueos-lotes/${bloqueoId}/liberar`,
      { nota },
      { context: this.context() },
    );
  }
  historialBloqueosLote(existencia: Existencia) {
    return this.http.get<ApiResponse<Pagina<BloqueoLote>>>(this.url + '/bloqueos-lotes', {
      params: params(
        {
          productoId: existencia.productoId,
          bodegaId: existencia.bodegaId,
          unidadMedidaId: existencia.unidadMedidaId,
          lote: existencia.lote ?? '__SIN_LOTE__',
          fechaVencimiento: existencia.fechaVencimiento ?? '__SIN_FECHA__',
        },
        1,
        100,
      ),
      context: this.context(),
    });
  }
  guardarConfiguracionStock(
    productoId: string,
    bodegaId: string,
    body: Omit<ConfiguracionStock, 'id' | 'productoId' | 'bodegaId'>,
  ) {
    return this.http.put<ApiResponse<ConfiguracionStock>>(
      `${this.url}/configuraciones-stock/${productoId}/${bodegaId}`,
      body,
      { context: this.context() },
    );
  }
  conteos(f: Filtros, p: number, l: number) {
    return this.http.get<ApiResponse<Pagina<Conteo>>>(this.url + '/conteos', {
      params: params(f, p, l),
      context: this.context(),
    });
  }
  conteo(id: string) {
    return this.http.get<ApiResponse<Conteo>>(this.url + '/conteos/' + id, {
      context: this.context(),
    });
  }
  crearConteo(body: unknown) {
    return this.http.post<ApiResponse<Conteo>>(this.url + '/conteos', body, {
      context: this.context(),
    });
  }
  editarConteo(id: string, body: unknown) {
    return this.http.put<ApiResponse<Conteo>>(this.url + '/conteos/' + id, body, {
      context: this.context(),
    });
  }
  traslados(f: Filtros, p: number, l: number) {
    return this.http.get<ApiResponse<Pagina<Traslado>>>(this.url + '/traslados', {
      params: params(f, p, l),
      context: this.context(),
    });
  }
  traslado(id: string) {
    return this.http.get<ApiResponse<Traslado>>(this.url + '/traslados/' + id, {
      context: this.context(),
    });
  }
  crearTraslado(body: unknown) {
    return this.http.post<ApiResponse<Traslado>>(this.url + '/traslados', body, {
      context: this.context(),
    });
  }
  kardex(f: Filtros, p: number, l: number) {
    return this.http.get<ApiResponse<Kardex>>(this.url + '/kardex', {
      params: params(f, p, l),
      context: this.context(),
    });
  }
  informe(tipo: InformeTipo, f: Filtros, p: number, l: number) {
    return this.http.get<ApiResponse<Pagina<Record<string, unknown>>>>(
      this.url + '/informes/' + tipo,
      { params: params(f, p, l), context: this.context() },
    );
  }
  movimiento(id: string) {
    return this.http.get<ApiResponse<Movimiento>>(this.url + '/movimientos/' + id, {
      context: this.context(),
    });
  }
  exportar(ruta: 'kardex' | InformeTipo, f: Filtros, formato: 'xlsx' | 'pdf') {
    const path = ruta === 'kardex' ? '/kardex' : '/informes/' + ruta;
    return this.http.get(this.url + path, {
      params: params(f, undefined, undefined, formato),
      responseType: 'blob',
      observe: 'response',
      context: this.context(),
    });
  }
}
export async function mensajeError(error: { error?: unknown; status?: number }): Promise<string> {
  let body = error.error;
  if (body instanceof Blob) {
    try {
      body = JSON.parse(await body.text());
    } catch {
      body = null;
    }
  }
  const message = (body as { message?: string })?.message;
  return message ?? 'No fue posible completar la operación.';
}

export async function mensajeErrorExportacion(error: { error?: unknown; status?: number }) {
  const message = await mensajeError(error);
  return error.status === 422
    ? `${message} Reduzca los filtros; la exportación admite hasta 10.000 filas.`
    : message;
}
