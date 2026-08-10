import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { User } from '../../models/user.model';
import { RolesService } from '../../../roles/services/roles.service';
import { UsersService } from '../../services/users.service';
// Módulos de Angular Material
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import Swal from 'sweetalert2';


@Component({
  selector: 'app-edit-user-dialog',
  standalone: true,
  templateUrl: './edit-user-dialog.html',
  styleUrl: './edit-user-dialog.scss',
  imports: [
    ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatIconModule, MatSelectModule, MatSlideToggleModule, MatButtonModule
  ]
})
export class EditUserDialog {

  private readonly fb = inject(FormBuilder);

  private readonly dialogRef = inject(MatDialogRef<EditUserDialog>);

  private readonly usersService = inject(UsersService);

  private readonly rolesService = inject(RolesService);

  readonly user = inject<User>(MAT_DIALOG_DATA);

  roles = signal<any[]>([]);

  form = this.fb.nonNullable.group({

    nombre: ['', Validators.required],

    correo: ['', [Validators.required, Validators.email]],

    rolId: ['', Validators.required],

    estado: [true]

  });

  ngOnInit() {

    this.form.patchValue({

      nombre: this.user.nombre,

      correo: this.user.correo,

      rolId: this.user.rolId,

      estado: this.user.estado

    });

    this.loadRoles();

  }

  loadRoles() {

    this.rolesService.getAll().subscribe({

      next: (resp) => {

        this.roles.set(resp.data);

      }

    });

  }

  update() {

    if (this.form.invalid) return;

    this.usersService
      .update(this.user.id, this.form.getRawValue())
      .subscribe({

        next: () => {

          this.dialogRef.close(true);
          Swal.fire({
            title: 'Usuario actualizado',
            text: `El usuario ${this.form.get('nombre')?.value} ha sido actualizado correctamente.`,
            icon: 'success',
            confirmButtonText: 'Aceptar'
          });
        }

      });

  }

}