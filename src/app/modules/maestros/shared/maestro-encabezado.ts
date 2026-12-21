import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-maestro-encabezado',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    <section class="app-page-header maestro-encabezado">
      <div class="app-page-header__title">
        @if (volver) {
          <a
            mat-icon-button
            class="app-back-button"
            [routerLink]="volver"
            [attr.aria-label]="etiquetaVolver"
            [title]="etiquetaVolver"
          >
            <mat-icon>arrow_back</mat-icon>
          </a>
        }
        <div class="app-page-header__icon">
          <mat-icon>{{ icono }}</mat-icon>
        </div>
        <div>
          <h1>{{ titulo }}</h1>
          <p>{{ descripcion }}</p>
        </div>
      </div>
      <div class="app-page-header__actions"><ng-content /></div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    .app-page-header__title {
      gap: 12px;
    }
    .app-back-button {
      flex-shrink: 0;
      border: 1px solid var(--data-border);
      border-radius: 10px;
      background: var(--data-surface);
      color: var(--data-muted);
    }
    .app-back-button:hover {
      background: var(--data-accent-soft);
      color: var(--data-accent);
    }
    @media (max-width: 600px) {
      .app-page-header__icon {
        display: none;
      }
    }
  `,
})
export class MaestroEncabezado {
  @Input({ required: true }) titulo = '';
  @Input() descripcion = '';
  @Input() icono = 'inventory_2';
  @Input() volver: string | null = '/maestros';
  @Input() etiquetaVolver = 'Volver a Maestros';
}
