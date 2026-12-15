import { MaestroEncabezado } from '../../shared/maestro-encabezado';
import { Component, OnInit, inject, signal } from '@angular/core';

import { MatDialog } from '@angular/material/dialog';

import { MatSnackBar } from '@angular/material/snack-bar';

import { MatButtonModule } from '@angular/material/button';

import { MatIconModule } from '@angular/material/icon';

import Swal from 'sweetalert2';

import { ProductosService } from './services/productos';

import { CategoriaProducto, Producto, UnidadMedida } from './models/producto.model';
import { CategoriasProductosService } from './services/categorias-productos';

import { ProductoTableComponent } from './components/producto-table/producto-table';

import { ProductoFormDialogComponent } from './components/producto-form-dialog/producto-form-dialog';

import { AppHeader } from '../../../../layouts/components/app-header/app-header';

import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { SessionService } from '../../../../core/auth/session.service';

@Component({
  selector: 'app-productos',

  standalone: true,

  imports: [
    MaestroEncabezado,
    ProductoTableComponent,
    AppHeader,
    AppFooter,
    MatIconModule,
    MatButtonModule,
  ],

  templateUrl: './productos.html',

  styleUrl: './productos.scss',
})
export class Productos implements OnInit {
  readonly session = inject(SessionService);
  readonly cargandoEdicion = signal(false);
  private readonly productosService = inject(ProductosService);

  private readonly catalogosService = inject(CategoriasProductosService);

  private readonly dialog = inject(MatDialog);

  private readonly snackBar = inject(MatSnackBar);

  readonly productos = signal<Producto[]>([]);

  readonly categorias = signal<CategoriaProducto[]>([]);

  readonly unidadesMedida = signal<UnidadMedida[]>([]);

  loading = false;

  private readonly router = inject(Router);

  volverAdministracion(): void {
    this.router.navigate(['/maestros']);
  }

  ngOnInit(): void {
    this.obtenerProductos();
    this.obtenerCatalogos();
  }

  private obtenerCatalogos(): void {
    this.catalogosService.getAll().subscribe({
      next: (response) => this.categorias.set(response.data ?? []),
      error: (error) => console.error('Error cargando categorías de productos:', error),
    });

    this.catalogosService.getAllUnidades().subscribe({
      next: (response) => this.unidadesMedida.set(response.data ?? []),
      error: (error) => console.error('Error cargando unidades de medida:', error),
    });
  }

  obtenerProductos(): void {
    this.loading = true;

    this.productosService.getAll().subscribe({
      next: (response) => {
        this.productos.set(response.data);

        this.loading = false;
      },

      error: (error) => {
        console.error('Error cargando productos:', error);

        this.loading = false;

        this.snackBar.open('Error cargando productos', 'Cerrar', {
          duration: 3000,
        });
      },
    });
  }

  nuevoProducto(): void {
    if (!this.session.hasPermission('Productos.Crear')) return;
    const dialogRef = this.dialog.open(ProductoFormDialogComponent, {
      width: '900px',
      maxWidth: '96vw',
      maxHeight: '92dvh',
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.obtenerProductos();
        void Swal.fire({
          title: 'Producto creado',
          icon: 'success',
          timer: 1800,
          showConfirmButton: false,
        });
      }
    });
  }

  editarProducto(producto: Producto): void {
    if (!this.session.hasPermission('Productos.Editar') || this.cargandoEdicion()) return;
    this.cargandoEdicion.set(true);
    this.productosService.getById(producto.id)
      .pipe(finalize(() => this.cargandoEdicion.set(false)))
      .subscribe({
        next: (response) => this.abrirEdicion(response.data),
        error: (error) => this.snackBar.open(
          error?.error?.message ?? 'No fue posible cargar los datos del producto.',
          'Cerrar', { duration: 4000 },
        ),
      });
  }

  private abrirEdicion(producto: Producto): void {
    const dialogRef = this.dialog.open(ProductoFormDialogComponent, {
      width: '900px',
      maxWidth: '96vw',
      maxHeight: '92dvh',
      disableClose: true,
      data: producto,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.obtenerProductos();
        void Swal.fire({
          title: 'Producto actualizado',
          icon: 'success',
          timer: 1800,
          showConfirmButton: false,
        });
      }
    });
  }

  eliminarProducto(producto: Producto): void {
    if (!this.session.hasPermission('Productos.Eliminar')) return;
    Swal.fire({
      title: '¿Eliminar producto?',

      text: `Se eliminará "${producto.nombre}".`,

      icon: 'warning',

      showCancelButton: true,

      confirmButtonText: 'Sí, eliminar',

      cancelButtonText: 'Cancelar',

      confirmButtonColor: '#C53633',

      cancelButtonColor: '#6c757d',

      reverseButtons: true,
    }).then((result) => {
      if (!result.isConfirmed) {
        return;
      }

      this.productosService.delete(producto.id).subscribe({
        next: (response) => {
          Swal.fire({
            title: 'Eliminado',

            text: response.message,

            icon: 'success',

            timer: 1800,

            showConfirmButton: false,
          });

          this.obtenerProductos();
        },

        error: (error) => {
          Swal.fire({
            title: 'Error',

            text: error?.error?.message ?? 'No fue posible eliminar el producto.',

            icon: 'error',
          });
        },
      });
    });
  }
}
