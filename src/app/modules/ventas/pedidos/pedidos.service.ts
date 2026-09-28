import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../../core/config/api.config';
import { ApiResponse } from '../../../core/interfaces/api-response.interface';
import { ClientePedido, PedidoVenta, ProductoDisponible, LineaCarrito } from './pedidos.model';

@Injectable({ providedIn: 'root' })
export class PedidosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.BASE_URL}/ventas/pedidos`;

  listar(): Observable<ApiResponse<PedidoVenta[]>> {
    return this.http.get<ApiResponse<PedidoVenta[]>>(this.url);
  }

  clientes(): Observable<ApiResponse<ClientePedido[]>> {
    return this.http.get<ApiResponse<ClientePedido[]>>(`${this.url}/clientes`);
  }

  productos(): Observable<ApiResponse<ProductoDisponible[]>> {
    return this.http.get<ApiResponse<ProductoDisponible[]>>(`${this.url}/productos-disponibles`);
  }

  crear(
    clienteId: string,
    observaciones: string,
    detalles: LineaCarrito[],
  ): Observable<ApiResponse<PedidoVenta>> {
    return this.http.post<ApiResponse<PedidoVenta>>(this.url, {
      clienteId,
      observaciones,
      detalles,
    });
  }

  actualizar(
    id: string,
    clienteId: string,
    observaciones: string,
    detalles: LineaCarrito[],
  ): Observable<ApiResponse<PedidoVenta>> {
    return this.http.put<ApiResponse<PedidoVenta>>(`${this.url}/${id}`, {
      clienteId,
      observaciones,
      detalles,
    });
  }

  confirmar(id: string): Observable<ApiResponse<PedidoVenta>> {
    return this.http.post<ApiResponse<PedidoVenta>>(`${this.url}/${id}/confirmar`, {});
  }

  cancelar(id: string, motivoCancelacion: string): Observable<ApiResponse<PedidoVenta>> {
    return this.http.post<ApiResponse<PedidoVenta>>(`${this.url}/${id}/cancelar`, {
      motivoCancelacion,
    });
  }
}
