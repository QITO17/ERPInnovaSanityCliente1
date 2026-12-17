import { CargosService, Cargo } from '../../../../maestros/pages/cargos/cargos.service';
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
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatButtonModule,
  ],
})
export class EditUserDialog {
  private readonly fb = inject(FormBuilder);

  private readonly dialogRef = inject(MatDialogRef<EditUserDialog>);

  private readonly usersService = inject(UsersService);

  private readonly rolesService = inject(RolesService);

  readonly user = inject<User>(MAT_DIALOG_DATA);

  roles = signal<any[]>([]);

  readonly cargos = signal<Cargo[]>([]);
  private readonly cargosService = inject(CargosService);
  readonly form = this.fb.nonNullable.group({
    nombre: ['', Validators.required],
    usuario: ['', [Validators.required, Validators.pattern(/^[a-z0-9._-]{3,100}$/)]],
    cargoId: this.fb.control<string | null>(null),

    correo: ['', [Validators.required, Validators.email]],

    rolId: ['', Validators.required],

    password: [
      '',
      [Validators.minLength(8), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).+$/)],
    ],
    estado: [true],
  });

  ngOnInit() {
    this.form.patchValue({
      nombre: this.user.nombre,
      usuario: this.user.usuario,
      cargoId: this.user.cargoId ?? null,

      correo: this.user.correo,

      rolId: this.user.rolId,

      estado: this.user.estado,
    });

    this.cargosService
      .getAll()
      .subscribe({
        next: (r) => this.cargos.set(r.data.filter((c) => c.estado || c.id === this.user.cargoId)),
      });
    this.loadRoles();
  }

  loadRoles() {
    this.rolesService.getForUsers().subscribe({
      next: (resp) => {
        this.roles.set(resp.data);
      },
    });
  }

  update() {
    this.form.controls.usuario.setValue(this.form.controls.usuario.value.trim().toLowerCase());
    if (this.form.invalid) return;

    this.usersService
      .update(this.user.id, {
        ...this.form.getRawValue(),
        password: this.form.controls.password.value || undefined,
      })
      .subscribe({
        error: (err) => {
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: err.error?.message ?? 'No fue posible actualizar el usuario.',
          });
        },
        next: () => {
          this.dialogRef.close(true);
          Swal.fire({
            title: 'Usuario actualizado',
            text: `El usuario ${this.form.get('nombre')?.value} ha sido actualizado correctamente.`,
            icon: 'success',
            confirmButtonText: 'Aceptar',
          });
        },
      });
  }
}
