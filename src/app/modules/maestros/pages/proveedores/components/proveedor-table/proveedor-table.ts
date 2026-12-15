import {
  MaestroFiltros,
  FiltroMaestro,
  fuenteMaestros,
  aplicarFiltroMaestro,
} from '../../../../shared/maestro-filtros';
import {
  AfterViewInit,
  Component,
  Input,
  Output,
  EventEmitter,
  ViewChild,
  SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Proveedor } from '../../models/proveedor.model';

@Component({
  selector: 'app-proveedor-table',
  standalone: true,
  templateUrl: './proveedor-table.html',
  styleUrl: './proveedor-table.scss',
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
export class ProveedorTableComponent implements AfterViewInit {
  @Input()
  proveedores: Proveedor[] = [];

  @Output()
  edit = new EventEmitter<Proveedor>();

  @Output()
  delete = new EventEmitter<Proveedor>();

  @Output() view = new EventEmitter<Proveedor>();

  @Input()
  loading = false;
  @Input() puedeEditar = false;
  @Input() puedeEliminar = false;

  displayedColumns = ['razonSocial', 'documento', 'roles', 'estado', 'acciones'];

  dataSource = fuenteMaestros<Proveedor>((fila) => [
    fila.razonSocial,
    fila.nombreComercial,
    fila.tipoDocumento,
    fila.numeroDocumento,
    fila.esCliente ? 'Cliente' : '',
    fila.esProveedor ? 'Proveedor' : '',
  ]);

  @ViewChild(MatPaginator)
  paginator!: MatPaginator;

  @ViewChild(MatSort)
  sort!: MatSort;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['proveedores']) {
      this.dataSource.data = this.proveedores;
    }
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  applyFilter(filtro: FiltroMaestro): void {
    aplicarFiltroMaestro(this.dataSource, filtro);
  }

  onEdit(proveedor: Proveedor): void {
    this.edit.emit(proveedor);
  }

  onDelete(proveedor: Proveedor): void {
    this.delete.emit(proveedor);
  }
}
