import { MaestroEncabezado } from '../../shared/maestro-encabezado';
import { Component, OnInit, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TercerosService } from './services/terceros';
import { Proveedor } from './models/proveedor.model';
import { ProveedorTableComponent } from './components/proveedor-table/proveedor-table';
import { ProveedorFormDialogComponent } from './components/proveedor-form-dialog/proveedor-form-dialog';
import { TerceroDetalleDialogComponent } from './components/tercero-detalle-dialog/tercero-detalle-dialog.component';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { Router } from '@angular/router';
import { SessionService } from '../../../../core/auth/session.service';

@Component({
  selector: 'app-proveedores',

  standalone: true,

  imports: [
    MaestroEncabezado,
    ProveedorTableComponent,
    AppFooter,
    AppHeader,
    MatIconModule,
    MatButtonModule,
  ],

  templateUrl: './proveedores.html',

  styleUrl: './proveedores.css',
})
export class Proveedores implements OnInit {
  private readonly proveedoresService = inject(TercerosService);

  private readonly dialog = inject(MatDialog);

  private readonly snackBar = inject(MatSnackBar);
  readonly session = inject(SessionService);

  readonly proveedores = signal<Proveedor[]>([]);
  readonly loading = signal(false);
  readonly cargandoEdicion = signal(false);

  ngOnInit(): void {
    this.obtenerProveedores();
  }

  obtenerProveedores(): void {
    this.loading.set(true);

    this.proveedoresService
      .getAll()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.proveedores.set(response.data);
        },

        error: (error) => {
          this.snackBar.open(error?.error?.message ?? 'Error cargando terceros', 'Cerrar', {
            duration: 3000,
          });
        },
      });
  }

  private readonly router = inject(Router);

  volverAdministracion(): void {
    this.router.navigate(['/maestros']);
  }

  nuevoProveedor(): void {
    if (!this.session.hasPermission('Proveedores.Crear')) return;

    const dialogRef = this.dialog.open(ProveedorFormDialogComponent, {
      width: '900px',
      maxWidth: '96vw',
      maxHeight: '92dvh',
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.obtenerProveedores();
      }
    });
  }

  editarProveedor(proveedor: Proveedor): void {
    if (!this.session.hasPermission('Proveedores.Editar') || this.cargandoEdicion()) return;
    this.cargandoEdicion.set(true);
    this.proveedoresService.getById(proveedor.id)
      .pipe(finalize(() => this.cargandoEdicion.set(false)))
      .subscribe({
        next: (response) => this.abrirEdicion(response.data),
        error: (error) => this.snackBar.open(
          error?.error?.message ?? 'No fue posible cargar los datos del tercero.',
          'Cerrar', { duration: 4000 },
        ),
      });
  }

  verDetalle(proveedor: Proveedor): void {
    if (!this.session.hasPermission('Proveedores.Ver')) return;
    this.dialog.open(TerceroDetalleDialogComponent, {
      width: '860px',
      maxWidth: '96vw',
      maxHeight: '92dvh',
      data: proveedor,
    }).afterClosed().subscribe(resultado => {
      if (resultado === 'editar') this.editarProveedor(proveedor);
    });
  }

  private abrirEdicion(proveedor: Proveedor): void {
    const dialogRef = this.dialog.open(ProveedorFormDialogComponent, {
      width: '900px',
      maxWidth: '96vw',
      maxHeight: '92dvh',
      disableClose: true,
      data: proveedor,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.obtenerProveedores();
      }
    });
  }

  eliminarProveedor(proveedor: Proveedor): void {
    if (!this.session.hasPermission('Proveedores.Eliminar')) return;

    if (
      !confirm(
        `¿Desea eliminar el tercero "${proveedor.razonSocial || proveedor.nombreComercial || proveedor.numeroDocumento}"?`,
      )
    ) {
      return;
    }

    this.proveedoresService.delete(proveedor.id).subscribe({
      next: () => {
        this.snackBar.open('Tercero eliminado correctamente', 'Cerrar', {
          duration: 3000,
        });

        this.obtenerProveedores();
      },

      error: (error) => {
        this.snackBar.open(error?.error?.message ?? 'Error al eliminar el tercero', 'Cerrar', {
          duration: 3000,
        });
      },
    });
  }
}
