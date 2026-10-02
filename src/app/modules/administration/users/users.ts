import { SessionService } from '../../../core/auth/session.service';
import { Component, inject, signal } from '@angular/core';
import { UserFormComponent } from './components/user-form/user-form';
import { UserTableComponent } from './components/user-table/user-table';
import { UsersService } from './services/users.service';
import { User } from './models/user.model';
import Swal from 'sweetalert2';
import { EditUserDialog } from './components/edit-user-dialog/edit-user-dialog';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AppHeader } from '../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../layouts/components/app-footer/app-footer';
import { Router } from '@angular/router';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [UserTableComponent, MatIcon, MatButtonModule, AppHeader, AppFooter],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users {
  readonly session = inject(SessionService);

  private readonly usersService = inject(UsersService);
  readonly reload = signal(0);
  readonly dialog = inject(MatDialog);
  users = signal<User[]>([]);
  selectedUser = signal<User | null>(null);

  private readonly router = inject(Router);

  volverAdministracion(): void {
    this.router.navigate(['/administracion']);
  }
  onUserSaved() {
    this.reload.update((v) => v + 1);
  }

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers() {
    this.usersService.getAll().subscribe({
      next: (response) => {
        console.log(response.data);
        this.users.set(response.data);
      },
    });
  }

  editUser(user: User): void {
    if (!this.session.hasPermission('Usuarios.Editar')) return;

    const dialogRef = this.dialog.open(EditUserDialog, {
      width: '850px',
      maxWidth: '90vw',
      disableClose: true,
      data: user,
    });

    dialogRef.afterClosed().subscribe((result) => {
      console.log(`Dialog result: ${result}`);
      this.loadUsers();
    });

    this.selectedUser.set(user);
  }

  deleteUser(user: User): void {
    if (!this.session.hasPermission('Usuarios.Eliminar')) return;

    Swal.fire({
      title: '¿Eliminar usuario?',
      text: `Se eliminará el usuario ${user.nombre}.`,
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

      this.usersService.delete(user.id).subscribe({
        next: (response) => {
          Swal.fire({
            title: 'Eliminado',
            text: response.message,
            icon: 'success',
            timer: 1800,
            showConfirmButton: false,
          });

          this.loadUsers();
        },
        error: (error) => {
          Swal.fire({
            title: 'Error',
            text: error.error?.message ?? 'No fue posible eliminar el usuario.',
            icon: 'error',
          });
        },
      });
    });
  }

  createUser(): void {
    if (!this.session.hasPermission('Usuarios.Crear')) return;

    const dialogRef = this.dialog.open(UserFormComponent, {
      width: '850px',

      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((saved) => {
      if (saved) {
        this.loadUsers();
      }
    });
  }
}
