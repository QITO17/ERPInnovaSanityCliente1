import { Component, OnInit, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ProveedoresService } from './services/proveedores';
import { Proveedor } from './models/proveedor.model';
import { ProveedorTableComponent } from './components/proveedor-table/proveedor-table';
import { ProveedorFormDialogComponent } from './components/proveedor-form-dialog/proveedor-form-dialog';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { Router } from '@angular/router';


@Component({
  selector: 'app-proveedores',

  standalone: true,

  imports: [
    ProveedorTableComponent,
    
    AppFooter,
    AppHeader,
    MatIconModule,
    MatButtonModule
  ],

  templateUrl: './proveedores.html',

  styleUrl: './proveedores.css'
})
export class Proveedores implements OnInit {

  private readonly proveedoresService =
    inject(ProveedoresService);

  private readonly dialog =
    inject(MatDialog);

  private readonly snackBar =
    inject(MatSnackBar);


  readonly proveedores =
    signal<Proveedor[]>([]);

  loading = false;


  ngOnInit(): void {

    this.obtenerProveedores();

  }


  obtenerProveedores(): void {

    this.loading = true;

    this.proveedoresService
      .getAll()
      .subscribe({

        next: (response) => {

          this.proveedores.set(
            response.data
          );

          this.loading = false;

        },

        error: () => {

          this.loading = false;

          this.snackBar.open(
            'Error cargando proveedores',
            'Cerrar',
            {
              duration: 3000
            }
          );

        }

      });

  }

  private readonly router = inject(Router);

  volverAdministracion(): void {
    this.router.navigate(['/maestros']);
  }

  nuevoProveedor(): void {

    const dialogRef = this.dialog.open(
      ProveedorFormDialogComponent,
      {
        width: '900px',
        maxWidth: '95vw',
        disableClose: true
      }
    );

    dialogRef.afterClosed().subscribe(result => {

      if (result) {

        this.obtenerProveedores();

      }

    });

  }


  editarProveedor(
    proveedor: Proveedor
  ): void {

    const dialogRef = this.dialog.open(
      ProveedorFormDialogComponent,
      {
        width: '900px',
        maxWidth: '95vw',
        disableClose: true,
        data: proveedor
      }
    );

    dialogRef.afterClosed().subscribe(result => {

      if (result) {

        this.obtenerProveedores();

      }

    });

  }


  eliminarProveedor(
    proveedor: Proveedor
  ): void {

    if (
      !confirm(
        `¿Desea eliminar el proveedor "${proveedor.razonSocial || proveedor.nombreComercial || proveedor.numeroDocumento}"?`
      )
    ) {

      return;

    }

    this.proveedoresService
      .delete(proveedor.id)
      .subscribe({

        next: () => {

          this.snackBar.open(
            'Proveedor eliminado correctamente',
            'Cerrar',
            {
              duration: 3000
            }
          );

          this.obtenerProveedores();

        },

        error: () => {

          this.snackBar.open(
            'Error al eliminar el proveedor',
            'Cerrar',
            {
              duration: 3000
            }
          );

        }

      });

  }

}
