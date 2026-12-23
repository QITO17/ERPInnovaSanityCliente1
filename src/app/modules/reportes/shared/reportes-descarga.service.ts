import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../../core/interceptors/error.interceptor';
import { API_CONFIG } from '../../../core/config/api.config';

@Injectable({ providedIn: 'root' })
export class ReportesDescargaService {
  private readonly http = inject(HttpClient);

  async descargar(
    ruta: string,
    filtros: Record<string, string | number | boolean>,
    nombre: string,
  ): Promise<void> {
    try {
      const blob = await firstValueFrom(
        this.http.get(`${API_CONFIG.BASE_URL}/reportes/${ruta}/pdf`, {
          params: new HttpParams({ fromObject: filtros }),
          responseType: 'blob',
          context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
        }),
      );
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = nombre;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      const respuesta = error as HttpErrorResponse;
      let mensaje = 'No fue posible generar el PDF. Inténtalo nuevamente.';
      if (respuesta.error instanceof Blob) {
        try {
          mensaje = JSON.parse(await respuesta.error.text()).message || mensaje;
        } catch {
          /* Respuesta sin JSON. */
        }
      } else if (respuesta.error?.message) mensaje = respuesta.error.message;
      await Swal.fire({
        title:
          respuesta.status === 404 ? 'Sin resultados para exportar' : 'No se pudo exportar el PDF',
        text: mensaje,
        icon: respuesta.status === 404 ? 'info' : 'error',
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#2f7075',
      });
    }
  }
}
