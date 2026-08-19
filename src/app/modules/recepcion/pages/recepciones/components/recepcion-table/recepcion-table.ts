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

import {
  CommonModule
} from '@angular/common';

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

import {
  Recepcion
} from '../../../../models/recepcion.model';


@Component({
  selector: 'app-recepcion-table',

  standalone: true,

  templateUrl: './recepcion-table.html',

  styleUrl: './recepcion-table.scss',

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
export class RecepcionTable
  implements AfterViewInit, OnChanges {


  @Input()
  recepciones: Recepcion[] = [];


  @Output()
  edit =
    new EventEmitter<Recepcion>();


  @Output()
  delete =
    new EventEmitter<Recepcion>();


  displayedColumns: string[] = [

    'numeroRecepcion',

    'fecha',

    'proveedor',

    'vehiculo',

    'lugarArea',

    'lote',

    'estado',

    'acciones'

  ];


  dataSource =
    new MatTableDataSource<Recepcion>([]);


  @ViewChild(MatPaginator)
  paginator!: MatPaginator;


  @ViewChild(MatSort)
  sort!: MatSort;


  ngOnChanges(
    changes: SimpleChanges
  ): void {

    if (
      changes['recepciones']
    ) {

      this.dataSource.data =
        this.recepciones;

    }

  }


  ngAfterViewInit(): void {

    this.dataSource.paginator =
      this.paginator;

    this.dataSource.sort =
      this.sort;

  }


  applyFilter(
    event: Event
  ): void {

    const value = (event.target as HTMLInputElement)
      .value
      .trim()
      .toLowerCase();


    this.dataSource.filter =
      value;


    if (
      this.dataSource.paginator
    ) {

      this.dataSource
        .paginator
        .firstPage();

    }

  }


  onEdit(
    recepcion: Recepcion
  ): void {

    this.edit.emit(
      recepcion
    );

  }


  onDelete(
    recepcion: Recepcion
  ): void {

    this.delete.emit(
      recepcion
    );

  }


  obtenerProveedor(
    recepcion: Recepcion
  ): string {

    return (
      recepcion.proveedor
        ?.razonSocial
      ??
      recepcion.proveedorId
      ??
      '-'
    );

  }


  obtenerVehiculo(
    recepcion: Recepcion
  ): string {

    if (
      recepcion.vehiculo
    ) {

      const placa =
        recepcion.vehiculo.placa;

      const codigo =
        recepcion.vehiculo.codigo;

      if (
        placa &&
        codigo
      ) {

        return `${placa} - ${codigo}`;

      }

      return (
        placa ||
        codigo ||
        '-'
      );

    }


    return (
      recepcion.vehiculoId ||
      '-'
    );

  }


  obtenerLugarArea(
    recepcion: Recepcion
  ): string {

    return (
      recepcion.lugarArea
        ?.nombre
      ??
      recepcion.lugarAreaId
      ??
      '-'
    );

  }


  formatearFecha(
    fecha?: string
  ): string {

    if (!fecha) {

      return '-';

    }


    const date =
      new Date(fecha);


    if (
      Number.isNaN(
        date.getTime()
      )
    ) {

      return fecha;

    }


    return new Intl.DateTimeFormat(
      'es-CO',
      {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      }
    ).format(date);

  }

}