import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableDataSource } from '@angular/material/table';

export interface FiltroMaestro {
  busqueda: string;
  estado: 'todos' | 'activos' | 'inactivos';
  rol: 'todos' | 'clientes' | 'proveedores' | 'ambos';
}

export const filtroMaestroVacio = (): FiltroMaestro => ({
  busqueda: '',
  estado: 'todos',
  rol: 'todos',
});
export const normalizarBusqueda = (valor: unknown): string =>
  String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function coincideMaestro(
  fila: { estado: boolean; esCliente?: boolean; esProveedor?: boolean },
  filtro: FiltroMaestro,
  texto: unknown[],
): boolean {
  const estado =
    filtro.estado === 'todos' || (filtro.estado === 'activos' ? fila.estado : !fila.estado);
  const rol =
    filtro.rol === 'todos' ||
    (filtro.rol === 'clientes' && fila.esCliente) ||
    (filtro.rol === 'proveedores' && fila.esProveedor) ||
    (filtro.rol === 'ambos' && fila.esCliente && fila.esProveedor);
  return Boolean(
    estado &&
    rol &&
    normalizarBusqueda(texto.join(' ')).includes(normalizarBusqueda(filtro.busqueda)),
  );
}

export function fuenteMaestros<T extends { estado: boolean }>(
  texto: (fila: T) => unknown[],
): MatTableDataSource<T> {
  const fuente = new MatTableDataSource<T>([]);
  fuente.filterPredicate = (fila, filtro) => coincideMaestro(fila, JSON.parse(filtro), texto(fila));
  return fuente;
}

export function aplicarFiltroMaestro<T>(
  fuente: MatTableDataSource<T>,
  filtro: FiltroMaestro,
): void {
  fuente.filter = JSON.stringify(filtro);
  fuente.paginator?.firstPage();
}

@Component({
  selector: 'app-maestro-filtros',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <div class="app-filter-bar">
      <mat-form-field appearance="outline" class="busqueda">
        <mat-label>Buscar {{ entidad }}</mat-label
        ><mat-icon matPrefix>search</mat-icon>
        <input
          matInput
          data-conservar-formato
          [placeholder]="placeholder"
          [ngModel]="filtro().busqueda"
          (ngModelChange)="cambiar({ busqueda: $event })"
        />
      </mat-form-field>
      <mat-form-field appearance="outline" class="seleccion">
        <mat-label>Estado</mat-label>
        <mat-select [value]="filtro().estado" (selectionChange)="cambiar({ estado: $event.value })">
          <mat-option value="todos">Todos</mat-option>
          <mat-option value="activos">Activos</mat-option>
          <mat-option value="inactivos">Inactivos</mat-option>
        </mat-select>
      </mat-form-field>
      @if (conRoles) {
        <mat-form-field appearance="outline" class="seleccion">
          <mat-label>Rol</mat-label>
          <mat-select [value]="filtro().rol" (selectionChange)="cambiar({ rol: $event.value })">
            <mat-option value="todos">Todos</mat-option>
            <mat-option value="clientes">Clientes</mat-option>
            <mat-option value="proveedores">Proveedores</mat-option>
            <mat-option value="ambos">Cliente y proveedor</mat-option>
          </mat-select>
        </mat-form-field>
      }
      <button
        mat-stroked-button
        type="button"
        class="limpiar"
        (click)="limpiar()"
        [disabled]="!filtro().busqueda && filtro().estado === 'todos' && filtro().rol === 'todos'"
      >
        <mat-icon>filter_alt_off</mat-icon>Limpiar
      </button>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .busqueda {
      flex: 1 1 260px;
      max-width: 480px;
    }
    .seleccion {
      flex: 0 1 180px;
    }
    .limpiar {
      min-height: 48px;
      margin-top: 4px;
    }
    @media (max-width: 600px) {
      .busqueda,
      .seleccion {
        flex: 1 1 100%;
        max-width: none;
      }
      .limpiar {
        width: 100%;
        margin-top: 0;
      }
    }
  `,
})
export class MaestroFiltros {
  @Input() entidad = '';
  @Input() placeholder = 'Nombre o descripción';
  @Input() conRoles = false;
  @Output() filtroChange = new EventEmitter<FiltroMaestro>();
  readonly filtro = signal(filtroMaestroVacio());
  cambiar(cambios: Partial<FiltroMaestro>): void {
    this.filtro.update((actual) => ({ ...actual, ...cambios }));
    this.filtroChange.emit(this.filtro());
  }
  limpiar(): void {
    this.filtro.set(filtroMaestroVacio());
    this.filtroChange.emit(this.filtro());
  }
}
