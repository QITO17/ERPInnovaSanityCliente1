import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_CONFIG } from '../../../core/config/api.config';
import { ApiResponse } from '../../../core/interfaces/api-response.interface';
import {
  CrearSolicitudMp,
  LoteSolicitudMp,
  SolicitudMp,
  TipoSolicitudMp,
} from '../models/solicitud-mp.model';

@Injectable({ providedIn: 'root' })
export class SolicitudesMpService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.BASE_URL}/produccion`;

  listar(filtros: { estado?: string; tipo?: string; ot?: string } = {}, ordenId?: string) {
    let params = new HttpParams();
    for (const [campo, valor] of Object.entries(filtros)) {
      if (valor) params = params.set(campo, valor);
    }
    const ruta = ordenId ? `/control/ordenes/${ordenId}/solicitudes-mp` : '/solicitudes-mp';
    return this.http.get<ApiResponse<{ solicitudes: SolicitudMp[]; pendientes: number }>>(
      `${this.url}${ruta}`,
      { params },
    );
  }

  catalogos(ordenId: string, tipo: TipoSolicitudMp) {
    return this.http.get<ApiResponse<{ lotes: LoteSolicitudMp[] }>>(
      `${this.url}/control/ordenes/${ordenId}/solicitudes-mp/catalogos`,
      { params: { tipo } },
    );
  }

  crear(ordenId: string, datos: CrearSolicitudMp) {
    return this.http.post<ApiResponse<SolicitudMp>>(
      `${this.url}/control/ordenes/${ordenId}/solicitudes-mp`,
      datos,
    );
  }

  resolver(id: string, accion: 'EJECUTAR' | 'RECHAZAR', observacion: string | null) {
    return this.http.post<ApiResponse<SolicitudMp>>(`${this.url}/solicitudes-mp/${id}/resolver`, {
      accion,
      observacion,
    });
  }
}
