import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { fromEvent, merge, timer, filter, exhaustMap, catchError, of, finalize, tap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { API_CONFIG } from '../../core/config/api.config';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../core/interceptors/error.interceptor';

interface NovedadesRecepcion {
  total: number;
  recepciones: {
    id: string;
    numero: string;
    accionesMejora: { id: string; observacion: string }[];
  }[];
}

@Component({
  selector: 'app-recepcion-alertas',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule, MatMenuModule],
  template: `
    <div class="alerts-bar">
      <button
        mat-stroked-button
        type="button"
        [matMenuTriggerFor]="menu"
        [attr.aria-label]="'Novedades de recepción: ' + datos().total + ' pendientes'"
      >
        <mat-icon>{{ datos().total ? 'notifications_active' : 'notifications_none' }}</mat-icon>
        Calidad · Recepción <span class="count">{{ datos().total }}</span>
      </button>
    </div>
    <mat-menu #menu="matMenu">
      @if (error()) {
        <button mat-menu-item type="button" (click)="actualizar()">
          No se pudo actualizar. Reintentar
        </button>
      }
      @for (recepcion of datos().recepciones; track recepcion.id) {
        <button
          mat-menu-item
          [routerLink]="['/recepcion', recepcion.id]"
          [queryParams]="{ tab: 'novedades' }"
        >
          <mat-icon>assignment_late</mat-icon>
          {{ recepcion.numero }} · {{ recepcion.accionesMejora.length }} por revisar
        </button>
      } @empty {
        @if (!error()) {
          <button mat-menu-item disabled>Sin novedades pendientes</button>
        }
      }
      <button mat-menu-item type="button" (click)="actualizar()" [disabled]="cargando()">
        <mat-icon>refresh</mat-icon>Actualizar novedades
      </button>
    </mat-menu>
  `,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }
      .alerts-bar {
        display: flex;
        justify-content: flex-end;
        padding: 12px var(--page-padding, 16px) 0;
      }
      button {
        max-width: 100%;
      }
      .count {
        margin-left: 8px;
        padding: 2px 8px;
        border-radius: 12px;
        background: #fff0d3;
        color: #80551d;
        font-weight: 700;
      }
    `,
  ],
})
export class RecepcionAlertasComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  readonly datos = signal<NovedadesRecepcion>({ total: 0, recepciones: [] });
  readonly error = signal(false);
  readonly cargando = signal(false);

  ngOnInit(): void {
    merge(timer(0, 30000), fromEvent(window, 'focus'))
      .pipe(
        filter(() => document.visibilityState !== 'hidden' && !this.cargando()),
        exhaustMap(() => this.consultar()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  private consultar() {
    this.cargando.set(true);
    return this.http
      .get<{ data: NovedadesRecepcion }>(
        `${API_CONFIG.BASE_URL}/recepciones/novedades-pendientes`,
        {
          context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
        },
      )
      .pipe(
        // Los datos provienen de las novedades persistidas: no dependen de un socket abierto.
        tap((respuesta) => {
          this.datos.set(respuesta.data);
          this.error.set(false);
        }),
        catchError(() => {
          this.error.set(true);
          return of(null);
        }),
        finalize(() => this.cargando.set(false)),
      );
  }

  actualizar(): void {
    if (!this.cargando()) this.consultar().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }
}
