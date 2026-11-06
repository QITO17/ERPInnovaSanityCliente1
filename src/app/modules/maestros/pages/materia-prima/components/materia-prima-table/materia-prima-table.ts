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

import { MateriaPrima } from '../../models/materia-prima.model';

@Component({
  selector: 'app-materia-prima-table',
  standalone: true,

  templateUrl: './materia-prima-table.html',

  styleUrl: './materia-prima-table.scss',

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
export class MateriaPrimaTable implements AfterViewInit {
  /*
   * ============================================================
   * DATOS
   * ============================================================
   */

  private _materiasPrimas: MateriaPrima[] = [];

  @Input()
  set materiasPrimas(value: MateriaPrima[]) {
    this._materiasPrimas = value ?? [];

    if (this.dataSource) {
      this.dataSource.data = this._materiasPrimas;
    }
  }

  get materiasPrimas(): MateriaPrima[] {
    return this._materiasPrimas;
  }

  /*
   * ============================================================
   * EVENTOS
   * ============================================================
   */

  @Output()
  edit = new EventEmitter<MateriaPrima>();

  @Output()
  delete = new EventEmitter<MateriaPrima>();

  /*
   * ============================================================
   * COLUMNAS
   * ============================================================
   */

  displayedColumns: string[] = [
    'codigo',

    'nombre',

    'descripcion',

    'unidadMedida',

    'estado',

    'acciones',
  ];

  /*
   * ============================================================
   * DATASOURCE
   * ============================================================
   */

  dataSource = fuenteMaestros<MateriaPrima>((fila) => [
    fila.codigo,
    fila.nombre,
    fila.descripcion,
    fila.unidadMedida,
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
   * EDITAR
   * ============================================================
   */

  onEdit(materiaPrima: MateriaPrima): void {
    this.edit.emit(materiaPrima);
  }

  /*
   * ============================================================
   * ELIMINAR
   * ============================================================
   */

  onDelete(materiaPrima: MateriaPrima): void {
    this.delete.emit(materiaPrima);
  }
}
