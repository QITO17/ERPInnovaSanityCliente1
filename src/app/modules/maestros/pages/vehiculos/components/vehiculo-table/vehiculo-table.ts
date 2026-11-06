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
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';

import { CommonModule } from '@angular/common';

import { MatTableModule } from '@angular/material/table';

import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';

import { MatSort, MatSortModule } from '@angular/material/sort';

import { MatIconModule } from '@angular/material/icon';

import { MatButtonModule } from '@angular/material/button';

import { MatTooltipModule } from '@angular/material/tooltip';

import { Vehiculo } from '../../models/vehiculo.model';

@Component({
  selector: 'app-vehiculo-table',

  standalone: true,

  templateUrl: './vehiculo-table.html',

  styleUrl: './vehiculo-table.scss',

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
export class VehiculoTable implements AfterViewInit, OnChanges {
  @Input()
  vehiculos: Vehiculo[] = [];

  @Output()
  edit = new EventEmitter<Vehiculo>();

  @Output()
  delete = new EventEmitter<Vehiculo>();

  displayedColumns = [
    'codigo',
    'placa',
    'tipoVehiculo',
    'marca',
    'capacidadKg',
    'estado',
    'acciones',
  ];

  dataSource = fuenteMaestros<Vehiculo>((fila) => [
    fila.codigo,
    fila.placa,
    fila.tipoVehiculo,
    fila.marca,
    fila.capacidadKg,
  ]);

  @ViewChild(MatPaginator)
  paginator!: MatPaginator;

  @ViewChild(MatSort)
  sort!: MatSort;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['vehiculos']) {
      this.dataSource.data = this.vehiculos;
    }
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;

    this.dataSource.sort = this.sort;
  }

  applyFilter(filtro: FiltroMaestro): void {
    aplicarFiltroMaestro(this.dataSource, filtro);
  }

  onEdit(vehiculo: Vehiculo): void {
    this.edit.emit(vehiculo);
  }

  onDelete(vehiculo: Vehiculo): void {
    this.delete.emit(vehiculo);
  }
}
