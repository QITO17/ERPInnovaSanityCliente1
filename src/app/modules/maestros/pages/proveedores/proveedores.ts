import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { ProveedoresService } from './services/proveedores';
import { Proveedor } from './models/proveedor.model';
import { ProveedorTableComponent } from './components/proveedor-table/proveedor-table';
import { ProveedorFormDialogComponent } from './components/proveedor-form-dialog/proveedor-form-dialog';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { Router } from '@angular/router';
import { SessionService } from '../../../../core/auth/session.service';

@Component({
  selector: 'app-proveedores',

  standalone: true,

  imports: [
    ProveedorTableComponent,
    AppFooter,
    AppHeader,
    MatIconModule,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
  ],

  templateUrl: './proveedores.html',

  styleUrl: './proveedores.css',
})
export class Proveedores implements OnInit {
  private readonly proveedoresService = inject(ProveedoresService);

  private readonly dialog = inject(MatDialog);

  private readonly snackBar = inject(MatSnackBar);
  readonly session = inject(SessionService);

  readonly proveedores = signal<Proveedor[]>([]);
  readonly filtroRol = signal('todos');
  readonly filtroEstado = signal('todos');

  readonly tercerosFiltrados = computed(() =>
    this.proveedores().filter((tercero) => {
      const rol = this.filtroRol();
      const estado = this.filtroEstado();
      const cumpleRol =
        rol === 'todos' ||
        (rol === 'clientes' && tercero.esCliente) ||
        (rol === 'proveedores' && tercero.esProveedor) ||
        (rol === 'ambos' && tercero.esCliente && tercero.esProveedor);
      const cumpleEstado =
        estado === 'todos' ||
        (estado === 'activos' && tercero.estado) ||
        (estado === 'inactivos' && !tercero.estado);
      return cumpleRol && cumpleEstado;
    }),
  );

  readonly loading = signal(false);

  ngOnInit(): void {
    this.obtenerProveedores();
  }

  obtenerProveedores(): void {
    this.loading.set(true);

    this.proveedoresService.getAll().pipe(finalize(() => this.loading.set(false))).subscribe({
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
      maxWidth: '95vw',
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.obtenerProveedores();
      }
    });
  }

  editarProveedor(proveedor: Proveedor): void {
    if (!this.session.hasPermission('Proveedores.Editar')) return;

    const dialogRef = this.dialog.open(ProveedorFormDialogComponent, {
      width: '900px',
      maxWidth: '95vw',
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
