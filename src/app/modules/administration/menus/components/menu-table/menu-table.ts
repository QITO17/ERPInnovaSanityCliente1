import {
  AfterViewInit,
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  OnChanges,
  SimpleChanges,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';

import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { MatDialog } from '@angular/material/dialog';

import { Menu } from '../../models/menu.model';
import { MenuFormDialogComponent } from '../menu-form-dialog/menu-form-dialog';

@Component({
  selector: 'app-menu-table',
  standalone: true,
  templateUrl: './menu-table.html',
  styleUrl: './menu-table.scss',
  imports: [
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatInputModule,
    MatFormFieldModule,
    MatButtonModule,
    MatIconModule
  ]
})
export class MenuTableComponent implements AfterViewInit, OnChanges {

  @Input() menus: Menu[] = [];

  @Output() edit = new EventEmitter<Menu>();

  @Output() delete = new EventEmitter<Menu>();

  private readonly dialog = inject(MatDialog);

  displayedColumns = [
    'icono',
    'nombre',
    'ruta',
    'orden',
    'acciones'
  ];

  dataSource = new MatTableDataSource<Menu>();

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  @ViewChild(MatSort) sort!: MatSort;

  ngOnChanges(changes: SimpleChanges): void {

    if (changes['menus']) {

      this.dataSource.data = this.menus;

    }

  }

  ngAfterViewInit(): void {

    this.dataSource.paginator = this.paginator;

    this.dataSource.sort = this.sort;

  }

  applyFilter(event: Event): void {

    const value = (event.target as HTMLInputElement).value;

    this.dataSource.filter = value.trim().toLowerCase();

    if (this.dataSource.paginator) {

      this.dataSource.paginator.firstPage();

    }

  }

  openDialog(): void {

    this.dialog.open(MenuFormDialogComponent, {

      width: '550px'

    }).afterClosed().subscribe(result => {

      if (result) {

        location.reload();

      }

    });

  }

}