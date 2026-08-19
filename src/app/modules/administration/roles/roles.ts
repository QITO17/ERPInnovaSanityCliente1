import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';

import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import Swal from 'sweetalert2';

import { RolesService } from './services/roles.service';
import { Role } from './models/role.model';

import { RoleTable } from './components/role-table/role-table';
import { RoleFormDialogComponent } from '../roles/components/role-form-dialog.component/role-form-dialog.component';

import { AppHeader } from '../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../layouts/components/app-footer/app-footer';
import { Router } from '@angular/router';

@Component({
  selector: 'app-roles',
  standalone: true,
  templateUrl: './roles.html',
  styleUrl: './roles.css',
  imports: [
    AppHeader,
    AppFooter,
    RoleTable,
    MatButtonModule,
    MatIconModule
  ]
})
export class Roles {

  private readonly rolesService = inject(RolesService);

  private readonly dialog = inject(MatDialog);
  private readonly cdr = inject(ChangeDetectorRef);
  roles = signal<Role[]>([]);

  ngOnInit(): void {

    this.loadRoles();

  }

  private readonly router = inject(Router);

  volverAdministracion(): void {
    this.router.navigate(['/maestros']);
  }

  loadRoles(): void {

    this.rolesService.getAll().subscribe({

      next: response => {

        this.roles.set(response.data);
        this.cdr.detectChanges();
      }

    });

  }

  createRole(): void {
    const dialogRef = this.dialog.open(RoleFormDialogComponent, {
      width: '1100px',
      maxWidth: '95vw',
      height: '90vh',
      maxHeight: '95vh',
      disableClose: true,
      panelClass: 'role-dialog'
    });

    dialogRef.afterClosed().subscribe(saved => {
      if (saved) {
        this.loadRoles();
      }
    });
  }

  editRole(role: Role): void {
    const dialogRef = this.dialog.open(RoleFormDialogComponent, {
      width: '1100px',
      maxWidth: '95vw',
      height: '90vh',
      maxHeight: '95vh',
      disableClose: true,
      panelClass: 'role-dialog',
      data: { role }
    });

    dialogRef.afterClosed().subscribe(saved => {
      if (saved) {
        this.loadRoles();
      }
    });
  }

  deleteRole(role: Role): void {

    Swal.fire({

      title: '¿Eliminar rol?',

      text: `${role.nombre}`,

      icon: 'warning',

      showCancelButton: true,

      confirmButtonText: 'Eliminar',

      cancelButtonText: 'Cancelar',

      confirmButtonColor: '#C53633'

    }).then(result => {

      if (!result.isConfirmed) {

        return;

      }

      this.rolesService.delete(role.id).subscribe({

        next: resp => {

          Swal.fire({

            icon: 'success',

            title: 'Rol eliminado',

            text: resp.message,

            timer: 1800,

            showConfirmButton: false

          });

          this.loadRoles();

        }

      });

    });

  }

}