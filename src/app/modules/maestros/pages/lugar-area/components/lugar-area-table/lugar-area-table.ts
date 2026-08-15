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

import { LugarArea } from '../../models/lugar-area.model';

@Component({
  selector: 'app-lugar-area-table',

  standalone: true,

  templateUrl: './lugar-area-table.html',

  styleUrl: './lugar-area-table.scss',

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
export class LugarAreaTable
  implements AfterViewInit, OnChanges {

  @Input()
  lugares: LugarArea[] = [];

  @Output()
  edit = new EventEmitter<LugarArea>();

  @Output()
  delete = new EventEmitter<LugarArea>();

  displayedColumns = [
    'codigo',
    'nombre',
    'descripcion',
    'estado',
    'acciones'
  ];

  dataSource =
    new MatTableDataSource<LugarArea>([]);

  @ViewChild(MatPaginator)
  paginator!: MatPaginator;

  @ViewChild(MatSort)
  sort!: MatSort;

  ngOnChanges(changes: SimpleChanges): void {

    if (changes['lugares']) {

      this.dataSource.data =
        this.lugares;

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

    this.dataSource.filter =
      value;

    this.paginator.firstPage();

  }

  onEdit(lugar: LugarArea): void {

    this.edit.emit(lugar);

  }

  onDelete(lugar: LugarArea): void {

    this.delete.emit(lugar);

  }

}