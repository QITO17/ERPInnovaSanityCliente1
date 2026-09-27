import {
    AfterViewInit,
    Component,
    EventEmitter,
    Input,
    Output,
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
    Bodega
} from '../../models/bodega.model';


@Component({
    selector: 'app-bodega-table',

    standalone: true,

    templateUrl: './bodega-table.html',

    styleUrl: './bodega-table.scss',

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
export class BodegaTable implements AfterViewInit {

    /* =========================================================
       DATOS
       ========================================================= */

    private _bodegas: Bodega[] = [];

    @Input()
    set bodegas(value: Bodega[]) {

        this._bodegas = value ?? [];

        if (this.dataSource) {
            this.dataSource.data = this._bodegas;
        }
    }

    get bodegas(): Bodega[] {
        return this._bodegas;
    }


    /* =========================================================
       EVENTOS
       ========================================================= */

    @Output()
    edit = new EventEmitter<Bodega>();

    @Output()
    delete = new EventEmitter<Bodega>();


    /* =========================================================
       COLUMNAS
       ========================================================= */

    displayedColumns: string[] = [
        'codigo',
        'nombre',
        'tipo',
        'descripcion',
        'direccion',
        'destinoPt',
        // 'responsableId',
        'estado',
        'acciones'
    ];


    /* =========================================================
       DATASOURCE
       ========================================================= */

    dataSource =
        new MatTableDataSource<Bodega>([]);


    /* =========================================================
       PAGINADOR
       ========================================================= */

    @ViewChild(MatPaginator)
    paginator!: MatPaginator;


    /* =========================================================
       ORDENAMIENTO
       ========================================================= */

    @ViewChild(MatSort)
    sort!: MatSort;


    /* =========================================================
       INICIALIZACIÓN
       ========================================================= */

    ngAfterViewInit(): void {

        this.dataSource.paginator = this.paginator;

        this.dataSource.sort = this.sort;

    }


    /* =========================================================
       FILTRO
       ========================================================= */

    applyFilter(event: Event): void {

        const value =
            (event.target as HTMLInputElement).value
                .trim()
                .toLowerCase();

        this.dataSource.filter = value;

        if (this.dataSource.paginator) {

            this.dataSource.paginator.firstPage();

        }
    }


    /* =========================================================
       EDITAR
       ========================================================= */

    onEdit(bodega: Bodega): void {

        this.edit.emit(bodega);

    }


    /* =========================================================
       ELIMINAR
       ========================================================= */

    onDelete(bodega: Bodega): void {

        this.delete.emit(bodega);

    }

}
