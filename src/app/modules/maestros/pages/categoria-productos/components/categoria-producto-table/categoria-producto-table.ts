import {
  MaestroFiltros,
  FiltroMaestro,
  fuenteMaestros,
  aplicarFiltroMaestro,
} from '../../../../shared/maestro-filtros';
import {
  AfterViewInit,
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  inject,
} from '@angular/core';

import { CommonModule } from '@angular/common';

import { MatTableModule } from '@angular/material/table';

import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';

import { MatSort, MatSortModule } from '@angular/material/sort';

import { MatIconModule } from '@angular/material/icon';

import { MatButtonModule } from '@angular/material/button';

import { CategoriaProducto } from '../../models/categoria-producto.model';

import { SessionService } from '../../../../../../core/auth/session.service';

@Component({
  selector: 'app-categoria-producto-table',
  standalone: true,

  templateUrl: './categoria-producto-table.html',

  styleUrl: './categoria-producto-table.scss',

  imports: [
    MaestroFiltros,
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatIconModule,
    MatButtonModule,
  ],
})
export class CategoriaProductoTable implements AfterViewInit {
  private readonly session = inject(SessionService);

  /*
   * ============================================================
   * DATOS
   * ============================================================
   */

  private _categorias: CategoriaProducto[] = [];

  @Input()
  set categorias(value: CategoriaProducto[]) {
    this._categorias = value ?? [];

    if (this.dataSource) {
      this.dataSource.data = this._categorias;
    }
  }

  get categorias(): CategoriaProducto[] {
    return this._categorias;
  }

  /*
   * ============================================================
   * EVENTOS
   * ============================================================
   */

  @Output()
  view = new EventEmitter<CategoriaProducto>();

  @Output()
  edit = new EventEmitter<CategoriaProducto>();

  @Output()
  delete = new EventEmitter<CategoriaProducto>();

  /*
   * ============================================================
   * PERMISOS
   * ============================================================
   */

  get canEdit(): boolean {
    return this.session.hasPermission('CategoriaProducto.Editar');
  }

  get canDelete(): boolean {
    return this.session.hasPermission('CategoriaProducto.Eliminar');
  }

  /*
   * ============================================================
   * COLUMNAS
   * ============================================================
   */

  displayedColumns: string[] = ['nombre', 'clasificacionMp', 'estado', 'acciones'];

  /*
   * ============================================================
   * DATASOURCE
   * ============================================================
   */

  dataSource = fuenteMaestros<CategoriaProducto>((fila) => [
    fila.nombre,
    fila.descripcion,
    this.getClasificacionMpLabel(fila.clasificacionMp),
  ]);

  /*
   * ============================================================
   * PAGINADOR
   * ============================================================
   */

  @ViewChild(MatPaginator)
  paginator!: MatPaginator;

  /*
   * ============================================================
   * ORDENAMIENTO
   * ============================================================
   */

  @ViewChild(MatSort)
  sort!: MatSort;

  /*
   * ============================================================
   * INICIALIZACIÓN
   * ============================================================
   */

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;

    this.dataSource.sort = this.sort;
  }

  /*
   * ============================================================
   * FILTRO
   * ============================================================
   */

  applyFilter(filtro: FiltroMaestro): void {
    aplicarFiltroMaestro(this.dataSource, filtro);
  }

  /*
   * ============================================================
   * MÉTODOS
   * ============================================================
   */

  getClasificacionMpLabel(clasificacion: string | null | undefined): string {
    if (!clasificacion) {
      return 'No aplica';
    }

    switch (clasificacion) {
      case 'PERECEDERA':
        return 'MP Perecedera';
      case 'NO_PERECEDERA':
        return 'MP No perecedera';
      default:
        return 'No aplica';
    }
  }

  getEstadoLabel(estado: boolean): string {
    return estado ? 'Activo' : 'Inactivo';
  }

  onView(categoria: CategoriaProducto): void {
    this.view.emit(categoria);
  }

  onEdit(categoria: CategoriaProducto): void {
    this.edit.emit(categoria);
  }

  onDelete(categoria: CategoriaProducto): void {
    this.delete.emit(categoria);
  }
}
