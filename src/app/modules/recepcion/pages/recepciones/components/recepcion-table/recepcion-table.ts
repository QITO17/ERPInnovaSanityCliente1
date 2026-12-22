import { tonoEstado, textoEstado } from '../../../../../../shared/estado';
import { CommonModule } from '@angular/common';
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
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';

import { Recepcion } from '../../../../models/recepcion.model';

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
    MatTooltipModule,
  ],
})
export class RecepcionTable implements AfterViewInit, OnChanges {
  readonly tonoEstado = tonoEstado;
  readonly textoEstado = textoEstado;
  @Input() recepciones: Recepcion[] = [];
  @Output() open = new EventEmitter<Recepcion>();

  displayedColumns: string[] = [
    'numero',
    'fechaRecepcion',
    'proveedor',
    'factura',
    'lotesProveedor',
    'estado',
    'acciones',
  ];
  dataSource = new MatTableDataSource<Recepcion>([]);

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['recepciones']) this.dataSource.data = this.recepciones;
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.dataSource.filterPredicate = (recepcion, filter) => {
      const texto = [
        recepcion.numero,
        recepcion.factura,
        recepcion.estado,
        recepcion.proveedor?.razonSocial,
        recepcion.proveedor?.numeroDocumento,
        ...(recepcion.detalles ?? []).flatMap((detalle) => [
          detalle.loteProveedor,
          detalle.producto?.nombre,
          detalle.producto?.codigo,
        ]),
      ]
        .filter((value): value is string => typeof value === 'string' && value.length > 0)
        .join(' ')
        .toLowerCase();
      return texto.includes(filter);
    };
  }

  applyFilter(event: Event): void {
    this.dataSource.filter = (event.target as HTMLInputElement).value.trim().toLowerCase();
    this.dataSource.paginator?.firstPage();
  }

  onOpen(recepcion: Recepcion): void {
    this.open.emit(recepcion);
  }

  obtenerProveedor(recepcion: Recepcion): string {
    return (
      recepcion.proveedor?.razonSocial ??
      recepcion.proveedor?.numeroDocumento ??
      recepcion.proveedorId
    );
  }

  obtenerLotesProveedor(recepcion: Recepcion): string {
    const lotes = (recepcion.detalles ?? [])
      .map((detalle) => detalle.loteProveedor)
      .filter(Boolean);
    return lotes.length ? [...new Set(lotes)].join(', ') : '—';
  }

  formatearFecha(fecha?: string): string {
    if (!fecha) return '—';
    const date = new Date(`${fecha.substring(0, 10)}T00:00:00`);
    return Number.isNaN(date.getTime())
      ? fecha
      : new Intl.DateTimeFormat('es-CO', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }).format(date);
  }

  obtenerEstadoTexto(estado?: string): string {
    return estado === 'TERMINADA'
      ? 'Terminada'
      : estado === 'EN_PROCESO'
        ? 'En proceso'
        : (estado ?? '—');
  }

  obtenerEstadoClase(estado?: string): string {
    return estado === 'TERMINADA' ? 'terminada' : 'en-proceso';
  }
}
