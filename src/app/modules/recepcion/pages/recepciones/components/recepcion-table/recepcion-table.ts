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
  edit = new EventEmitter<Recepcion>();

  @Output()
  delete = new EventEmitter<Recepcion>();

  displayedColumns: string[] = [
    'numero',
    'fechaRecepcion',
    'proveedor',
    'bodega',
    'lugarArea',
    'vehiculo',
    'lotes',
    'estado',
    'acciones'
  ];

  dataSource = new MatTableDataSource<Recepcion>([]);

  @ViewChild(MatPaginator)
  paginator!: MatPaginator;

  @ViewChild(MatSort)
  sort!: MatSort;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['recepciones']) {
      this.dataSource.data = this.recepciones;
    }
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    this.dataSource.filterPredicate = (
      recepcion: Recepcion,
      filter: string
    ): boolean => {

      const texto = [
        recepcion.numero,
        recepcion.estado,
        recepcion.proveedor?.razonSocial,
        recepcion.proveedor?.numeroDocumento,
        recepcion.bodega?.codigo,
        recepcion.bodega?.nombre,
        recepcion.lugarArea?.codigo,
        recepcion.lugarArea?.nombre,
        recepcion.vehiculos
          ?.map(v => v.vehiculo?.placa)
          .join(' '),
        recepcion.detalles
          ?.map(d => d.lote)
          .join(' ')
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return texto.includes(filter);
    };
  }

  applyFilter(event: Event): void {
    const value = (
      event.target as HTMLInputElement
    )
      .value
      .trim()
      .toLowerCase();

    this.dataSource.filter = value;

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  onEdit(recepcion: Recepcion): void {
    this.edit.emit(recepcion);
  }

  onDelete(recepcion: Recepcion): void {
    this.delete.emit(recepcion);
  }

  obtenerProveedor(recepcion: Recepcion): string {
    return (
      recepcion.proveedor?.razonSocial ??
      recepcion.proveedor?.numeroDocumento ??
      recepcion.proveedorId ??
      '-'
    );
  }

  obtenerBodega(recepcion: Recepcion): string {
    return (
      recepcion.bodega?.nombre ??
      recepcion.bodega?.codigo ??
      recepcion.bodegaId ??
      '-'
    );
  }

  obtenerVehiculos(recepcion: Recepcion): string {
    if (
      !recepcion.vehiculos ||
      recepcion.vehiculos.length === 0
    ) {
      return '-';
    }

    return recepcion.vehiculos
      .map(relacion => {
        const vehiculo = relacion.vehiculo;

        if (!vehiculo) {
          return relacion.vehiculoId;
        }

        if (vehiculo.placa && vehiculo.codigo) {
          return `${vehiculo.placa} - ${vehiculo.codigo}`;
        }

        return (
          vehiculo.placa ??
          vehiculo.codigo ??
          relacion.vehiculoId
        );
      })
      .join(', ');
  }

  obtenerLugarArea(recepcion: Recepcion): string {
    return (
      recepcion.lugarArea?.nombre ??
      recepcion.lugarArea?.codigo ??
      recepcion.lugarAreaId ??
      '-'
    );
  }

  obtenerLotes(recepcion: Recepcion): string {
    if (
      !recepcion.detalles ||
      recepcion.detalles.length === 0
    ) {
      return '-';
    }

    const lotes = recepcion.detalles
      .map(detalle => detalle.lote)
      .filter(
        (lote): lote is string =>
          !!lote
      );

    if (lotes.length === 0) {
      return '-';
    }

    return [...new Set(lotes)].join(', ');
  }

  formatearFecha(fecha?: string): string {
    if (!fecha) {
      return '-';
    }

    const date = new Date(fecha);

    if (Number.isNaN(date.getTime())) {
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

  obtenerEstadoTexto(
    estado?: string
  ): string {

    if (!estado) {
      return '-';
    }

    switch (estado.toUpperCase()) {
      case 'PENDIENTE':
        return 'Pendiente';

      case 'RECIBIDA':
        return 'Recibida';

      case 'RECHAZADA':
        return 'Rechazada';

      case 'ANULADA':
        return 'Anulada';

      default:
        return estado;
    }
  }

  obtenerEstadoClase(
    estado?: string
  ): string {

    switch (estado?.toUpperCase()) {

      case 'RECIBIDA':
        return 'recibida';

      case 'RECHAZADA':
        return 'rechazada';

      case 'ANULADA':
        return 'anulada';

      case 'PENDIENTE':
      default:
        return 'pendiente';
    }
  }
}