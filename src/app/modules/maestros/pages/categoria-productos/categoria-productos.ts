import { MaestroEncabezado } from '../../shared/maestro-encabezado';
import { Component, inject, signal } from '@angular/core';

import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

import Swal from 'sweetalert2';

import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';

import { CategoriaProductoService } from './services/categoria-producto';

import { CategoriaProductoTable as CategoriaProductoTableComponent } from './components/categoria-producto-table/categoria-producto-table';

import { CategoriaProductoFormDialogComponent } from './components/categoria-producto-form-dialog/categoria-producto-form-dialog';

import { CategoriaProducto as CategoriaProductoModelo } from './models/categoria-producto.model';

import { Router } from '@angular/router';
import { SessionService } from '../../../../core/auth/session.service';

@Component({
  selector: 'app-categoria-producto',

  standalone: true,

  imports: [
    MaestroEncabezado,
    MatIconModule,
    MatButtonModule,
    AppFooter,
    AppHeader,
    CategoriaProductoTableComponent,
  ],

  templateUrl: './categoria-productos.html',

  styleUrl: './categoria-productos.scss',
})
export class CategoriaProductos {
  private readonly categoriaProductoService = inject(CategoriaProductoService);

  private readonly dialog = inject(MatDialog);

  private readonly router = inject(Router);

  private readonly session = inject(SessionService);

  readonly categorias = signal<CategoriaProductoModelo[]>([]);

  get canCreate(): boolean {
    return this.session.hasPermission('CategoriaProducto.Crear');
  }

  get canView(): boolean {
    return this.session.hasPermission('CategoriaProducto.Ver');
  }

  ngOnInit(): void {
    if (!this.canView) {
      this.router.navigate(['/home']);
      return;
    }

    this.loadCategorias();
  }

  /**
   * Cargar categorías de productos
   */
  loadCategorias(): void {
    this.categoriaProductoService.getAll().subscribe({
      next: (response) => {
        this.categorias.set(response.data);
      },

      error: (error) => {
        console.error('Error cargando categorías:', error);

        Swal.fire({
          title: 'Error',
          text: error?.error?.message ?? 'No fue posible cargar las categorías de productos.',
          icon: 'error',
        });
      },
    });
  }

  /**
   * Crear categoría
   */
  createCategoria(): void {
    const dialogRef = this.dialog.open(CategoriaProductoFormDialogComponent, {
      width: '900px',
      maxWidth: '96vw',
      maxHeight: '92dvh',
      disableClose: true,

      data: null,
    });

    dialogRef.afterClosed().subscribe((saved) => {
      if (!saved) {
        return;
      }

      this.loadCategorias();
      void Swal.fire({
        title: 'Categoría creada',
        icon: 'success',
        timer: 1800,
        showConfirmButton: false,
      });
    });
  }

  /**
   * Ver detalles de categoría
   */
  viewCategoria(categoria: CategoriaProductoModelo): void {
    const detalles = [
      categoria.descripcion || 'Sin descripción',
      'Clasificación MP: ' + this.getClasificacionMpLabel(categoria.clasificacionMp),
      'Estado: ' + (categoria.estado ? 'Activo' : 'Inactivo'),
      categoria.createdAt ? 'Creado: ' + new Date(categoria.createdAt).toLocaleString('es-CO') : '',
      categoria.updatedAt
        ? 'Actualizado: ' + new Date(categoria.updatedAt).toLocaleString('es-CO')
        : '',
    ]
      .filter(Boolean)
      .join('\n');
    void Swal.fire({
      titleText: categoria.nombre,
      text: detalles,
      icon: 'info',
      confirmButtonText: 'Cerrar',
      confirmButtonColor: '#2f7075',
    });
  }

  /**
   * Editar categoría
   */
  editCategoria(categoria: CategoriaProductoModelo): void {
    const dialogRef = this.dialog.open(CategoriaProductoFormDialogComponent, {
      width: '900px',
      maxWidth: '96vw',
      maxHeight: '92dvh',
      disableClose: true,

      data: categoria,
    });

    dialogRef.afterClosed().subscribe((saved) => {
      if (!saved) {
        return;
      }

      this.loadCategorias();
      void Swal.fire({
        title: 'Categoría actualizada',
        icon: 'success',
        timer: 1800,
        showConfirmButton: false,
      });
    });
  }

  /**
   * Eliminar categoría
   */
  deleteCategoria(categoria: CategoriaProductoModelo): void {
    const deleteMessage = `Se eliminará "${categoria.nombre}".`;

    Swal.fire({
      title: '¿Eliminar categoría?',

      text: deleteMessage,

      icon: 'warning',

      showCancelButton: true,

      confirmButtonText: 'Sí, eliminar',

      cancelButtonText: 'Cancelar',

      confirmButtonColor: '#2f7075',

      cancelButtonColor: '#6c757d',

      reverseButtons: true,
    }).then((result) => {
      if (!result.isConfirmed) {
        return;
      }

      this.categoriaProductoService.delete(categoria.id).subscribe({
        next: (response) => {
          Swal.fire({
            title: 'Eliminada',

            text: response.message,

            icon: 'success',

            timer: 1800,

            showConfirmButton: false,
          });

          this.loadCategorias();
        },

        error: (error) => {
          console.error('Error eliminando categoría:', error);

          Swal.fire({
            title: 'Error',

            text: error?.error?.message ?? 'No fue posible eliminar la categoría.',

            icon: 'error',
          });
        },
      });
    });
  }

  /**
   * Volver a maestros
   */
  volverMaestros(): void {
    this.router.navigate(['/maestros']);
  }

  /**
   * Obtener etiqueta de clasificación MP
   */
  private getClasificacionMpLabel(clasificacion: string | null | undefined): string {
    if (!clasificacion) {
      return 'No aplica';
    }

    switch (clasificacion) {
      case 'PERECEDERA':
        return 'MP Perecedera';
      case 'NO_PERECEDERA':
        return 'MP No perecedera';
      default:
        return 'No aplica';
    }
  }
}
