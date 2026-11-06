import {
  MaestroFiltros,
  FiltroMaestro,
  fuenteMaestros,
  aplicarFiltroMaestro,
} from '../../../../shared/maestro-filtros';
import { AfterViewInit, Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';

import { CommonModule } from '@angular/common';

import { MatTableModule } from '@angular/material/table';

import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';

import { MatSort, MatSortModule } from '@angular/material/sort';

import { MatIconModule } from '@angular/material/icon';

import { MatButtonModule } from '@angular/material/button';

import { MatTooltipModule } from '@angular/material/tooltip';

import { Bodega } from '../../models/bodega.model';

@Component({
  selector: 'app-bodega-table',

  standalone: true,

  templateUrl: './bodega-table.html',

  styleUrl: './bodega-table.scss',

  imports: [
    MaestroFiltros,
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
  ],
})
export class BodegaTable implements AfterViewInit {
  /* =========================================================
       DATOS
       ========================================================= */

  private _bodegas: Bodega[] = [];

  @Input()
  set bodegas(value: Bodega[]) {
    this._bodegas = value ?? [];

    if (this.dataSource) {
      this.dataSource.data = this._bodegas;
    }
  }

  get bodegas(): Bodega[] {
    return this._bodegas;
  }

  /* =========================================================
       EVENTOS
       ========================================================= */

  @Output()
  edit = new EventEmitter<Bodega>();

  @Output()
  delete = new EventEmitter<Bodega>();

  /* =========================================================
       COLUMNAS
       ========================================================= */

  displayedColumns: string[] = [
    'nombre',
    'tipo',
    'descripcion',
    'direccion',
    'destinoPt',
    // 'responsableId',
    'estado',
    'acciones',
  ];

  /* =========================================================
       DATASOURCE
       ========================================================= */

  dataSource = fuenteMaestros<Bodega>((fila) => [
    fila.nombre,
    fila.tipo,
    fila.descripcion,
    fila.direccion,
    fila.esBodegaPtDefault ? 'Predeterminada PT' : '',
  ]);

  /* =========================================================
       PAGINADOR
       ========================================================= */

  @ViewChild(MatPaginator)
  paginator!: MatPaginator;

  /* =========================================================
       ORDENAMIENTO
       ========================================================= */

  @ViewChild(MatSort)
  sort!: MatSort;

  /* =========================================================
       INICIALIZACIÓN
       ========================================================= */

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;

    this.dataSource.sort = this.sort;
  }

  /* =========================================================
       FILTRO
       ========================================================= */

  applyFilter(filtro: FiltroMaestro): void {
    aplicarFiltroMaestro(this.dataSource, filtro);
  }

  /* =========================================================
       EDITAR
       ========================================================= */

  onEdit(bodega: Bodega): void {
    this.edit.emit(bodega);
  }

  /* =========================================================
       ELIMINAR
       ========================================================= */

  onDelete(bodega: Bodega): void {
    this.delete.emit(bodega);
  }
}
