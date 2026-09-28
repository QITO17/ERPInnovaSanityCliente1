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
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Proveedor } from '../../models/proveedor.model';

@Component({
  selector: 'app-proveedor-table',
  standalone: true,
  templateUrl: './proveedor-table.html',
  styleUrl: './proveedor-table.scss',
  imports: [
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
  ],
})
export class ProveedorTableComponent implements AfterViewInit {
  @Input()
  proveedores: Proveedor[] = [];

  @Output()
  edit = new EventEmitter<Proveedor>();

  @Output()
  delete = new EventEmitter<Proveedor>();

  @Input()
  loading = false;
  @Input() puedeEditar = false;
  @Input() puedeEliminar = false;

  displayedColumns = ['razonSocial', 'documento', 'roles', 'estado', 'acciones'];

  dataSource = new MatTableDataSource<Proveedor>();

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

  applyFilter(event: Event): void {
    const value = (event.target as HTMLInputElement).value.trim().toLowerCase();

    this.dataSource.filter = value;

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  onEdit(proveedor: Proveedor): void {
    this.edit.emit(proveedor);
  }

  onDelete(proveedor: Proveedor): void {
    this.delete.emit(proveedor);
  }
}
