import {
  AfterViewInit,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  MatTableDataSource,
  MatTableModule
} from '@angular/material/table';

import {
  MatPaginator,
  MatPaginatorModule
} from '@angular/material/paginator';

import {
  MatSort,
  MatSortModule
} from '@angular/material/sort';

import {
  MatFormFieldModule
} from '@angular/material/form-field';

import {
  MatInputModule
} from '@angular/material/input';

import {
  MatIconModule
} from '@angular/material/icon';

import {
  MatButtonModule
} from '@angular/material/button';

import {
  MatTooltipModule
} from '@angular/material/tooltip';

import { Vehiculo } from '../../models/vehiculo.model';

@Component({
  selector: 'app-vehiculo-table',

  standalone: true,

  templateUrl: './vehiculo-table.html',

  styleUrl: './vehiculo-table.scss',

  imports: [
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule
  ]
})
export class VehiculoTable
  implements AfterViewInit, OnChanges {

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
    'acciones'
  ];

  dataSource =
    new MatTableDataSource<Vehiculo>([]);

  @ViewChild(MatPaginator)
  paginator!: MatPaginator;

  @ViewChild(MatSort)
  sort!: MatSort;

  ngOnChanges(changes: SimpleChanges): void {

    if (changes['vehiculos']) {

      this.dataSource.data =
        this.vehiculos;

    }

  }

  ngAfterViewInit(): void {

    this.dataSource.paginator =
      this.paginator;

    this.dataSource.sort =
      this.sort;

  }

  applyFilter(event: Event): void {

    const value =
      (event.target as HTMLInputElement)
        .value
        .trim()
        .toLowerCase();

    this.dataSource.filter = value;

    if (this.dataSource.paginator) {

      this.dataSource.paginator.firstPage();

    }

  }

  onEdit(vehiculo: Vehiculo): void {

    this.edit.emit(vehiculo);

  }

  onDelete(vehiculo: Vehiculo): void {

    this.delete.emit(vehiculo);

  }

}