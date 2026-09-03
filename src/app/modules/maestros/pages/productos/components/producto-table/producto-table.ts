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

import { MatTableDataSource, MatTableModule } from '@angular/material/table';

import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';

import { MatSort, MatSortModule } from '@angular/material/sort';

import { MatFormFieldModule } from '@angular/material/form-field';

import { MatInputModule } from '@angular/material/input';

import { MatIconModule } from '@angular/material/icon';

import { MatButtonModule } from '@angular/material/button';

import { MatTooltipModule } from '@angular/material/tooltip';

import { CategoriaProducto, Producto, UnidadMedida } from '../../models/producto.model';

@Component({
  selector: 'app-producto-table',
  standalone: true,

  templateUrl: './producto-table.html',

  styleUrl: './producto-table.scss',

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
export class ProductoTableComponent implements AfterViewInit, OnChanges {
  @Input()
  productos: Producto[] = [];

  @Input()
  categorias: CategoriaProducto[] = [];

  @Input()
  unidadesMedida: UnidadMedida[] = [];

  @Output()
  edit = new EventEmitter<Producto>();

  @Output()
  delete = new EventEmitter<Producto>();

  displayedColumns: string[] = [
    'codigo',
    'nombre',
    'categoria',
    'unidadMedida',
    'descripcion',
    'estado',
    'acciones',
  ];

  dataSource = new MatTableDataSource<Producto>([]);

  @ViewChild(MatPaginator)
  paginator!: MatPaginator;

  @ViewChild(MatSort)
  sort!: MatSort;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['productos']) {
      this.dataSource.data = this.productos;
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

  onEdit(producto: Producto): void {
    this.edit.emit(producto);
  }

  onDelete(producto: Producto): void {
    this.delete.emit(producto);
  }

  obtenerCategoria(producto: Producto): CategoriaProducto | undefined {
    return producto.categoriaProducto
      ?? producto.categoria
      ?? this.categorias.find(categoria => categoria.id === producto.categoriaProductoId);
  }

  obtenerUnidadMedida(producto: Producto): UnidadMedida | undefined {
    const relacion = producto.unidadMedida;
    if (relacion && typeof relacion !== 'string') {
      return relacion;
    }
    return this.unidadesMedida.find(unidad => unidad.id === producto.unidadMedidaId);
  }
}
