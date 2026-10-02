import { Component, inject, signal } from '@angular/core';
import { AppFooter } from '../../../layouts/components/app-footer/app-footer';
import { AppHeader } from '../../../layouts/components/app-header/app-header';
import { PermissionTableComponent } from './components/permission-table/permission-table';
import { PermissionsService } from './services/permissions.service';
import { Permission } from './models/permission.model';
import Swal from 'sweetalert2';
import { MatDialog } from '@angular/material/dialog';
import { PermissionFormDialogComponent } from './components/permission-form-dialog/permission-form-dialog';
import { RoleFormDialogComponent } from '../roles/components/role-form-dialog.component/role-form-dialog.component';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';

@Component({
  selector: 'app-permissions',
  imports: [AppHeader, AppFooter, PermissionTableComponent, MatIconModule, MatButtonModule],
  templateUrl: './permissions.html',
  styleUrl: './permissions.css',
})
export class Permissions {
  private readonly router = inject(Router);
  private readonly permissionsService = inject(PermissionsService);
  permissions = signal<Permission[]>([]);
  private readonly dialog = inject(MatDialog);
  selectedPermission = signal<Permission | null>(null);

  volverAdministracion(): void {
    void this.router.navigate(['/administracion']);
  }

  ngOnInit() {
    this.loadPermissions();
  }

  loadPermissions() {
    this.permissionsService.getAll().subscribe({
      next: (resp) => {
        console.log(resp.data);
        this.permissions.set(resp.data);
      },
    });
  }

  editPermission(permission: Permission): void {
    const dialogRef = this.dialog.open(PermissionFormDialogComponent, {
      width: '700px',

      maxWidth: '90vw',

      disableClose: true,

      data: permission,
    });

    dialogRef.afterClosed().subscribe((saved) => {
      if (saved) {
        this.loadPermissions();
      }
    });

    this.selectedPermission.set(permission);
  }

  deletePermission(permission: Permission): void {
    Swal.fire({
      title: '¿Eliminar permiso?',

      text: `Se eliminará el permiso "${permission.nombre}".`,

      icon: 'warning',

      showCancelButton: true,

      confirmButtonText: 'Sí, eliminar',

      cancelButtonText: 'Cancelar',

      confirmButtonColor: '#d33',

      cancelButtonColor: '#6c757d',

      reverseButtons: true,
    }).then((result) => {
      if (!result.isConfirmed) {
        return;
      }

      this.permissionsService.delete(permission.id).subscribe({
        next: (response) => {
          Swal.fire({
            title: 'Eliminado',

            text: response.message,

            icon: 'success',

            timer: 1800,

            showConfirmButton: false,
          });

          this.loadPermissions();
        },

        error: (error) => {
          Swal.fire({
            title: 'Error',

            text: error.error?.message ?? 'No fue posible eliminar el permiso.',

            icon: 'error',
          });
        },
      });
    });
  }

  createPermission(): void {
    const dialogRef = this.dialog.open(PermissionFormDialogComponent, {
      width: '700px',

      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((saved) => {
      if (saved) {
        this.loadPermissions();
      }
    });
  }
}
