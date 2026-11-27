import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { shareReplay } from 'rxjs';
import { DocumentoManual } from './manuales.model';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../core/interceptors/error.interceptor';

@Injectable({ providedIn: 'root' })
export class ManualesService {
  private readonly http = inject(HttpClient);
  private readonly contenido = this.http
    .get<DocumentoManual>('/manuales/contenido.json', {
      context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
    })
    .pipe(shareReplay({ bufferSize: 1, refCount: true }));

  obtener() {
    return this.contenido;
  }
}
