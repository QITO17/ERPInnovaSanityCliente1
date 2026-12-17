import { CargosService, Cargo } from '../../../../maestros/pages/cargos/cargos.service';
import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { UsersService as UserService } from '../../services/users.service';
import { RolesService as RoleService } from '../../../roles/services/roles.service';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { User } from '../../models/user.model';
import { Role } from '../../../roles/models/role.model';
import { ApiResponse } from '../../../../../core/interfaces/api-error.interface';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-user-form',
  standalone: true,
  templateUrl: './user-form.html',
  styleUrl: './user-form.scss',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatDividerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
    MatSelectModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
})
export class UserFormComponent {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private roleService = inject(RoleService);
  private destroyRef = inject(DestroyRef);
  readonly loading = signal(false);
  readonly hidePassword = signal(true);
  private readonly dialogRef = inject(MatDialogRef<UserFormComponent>);
  readonly roles = signal<Role[]>([]);
  readonly Getroles = signal<ApiResponse<Role[]>>({
    success: false,
    message: '',
    data: [],
  });

  readonly cargos = signal<Cargo[]>([]);
  private readonly cargosService = inject(CargosService);
  readonly form = this.fb.nonNullable.group({
    nombre: ['', Validators.required],
    usuario: ['', [Validators.required, Validators.pattern(/^[a-z0-9._-]{3,100}$/)]],
    cargoId: this.fb.control<string | null>(null),

    correo: ['', [Validators.required, Validators.email]],

    password: [''],

    rolId: ['', Validators.required],

    estado: [true],
  });

  ngOnInit(): void {
    this.cargosService
      .getAll()
      .subscribe({ next: (r) => this.cargos.set(r.data.filter((c) => c.estado)) });
    this.loadRoles();

    this.form.controls.password.addValidators([
      Validators.required,
      Validators.minLength(8),
      Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).+$/),
    ]);
  }

  loadRoles() {
    this.roleService
      .getForUsers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        this.Getroles.set(res);

        this.roles.set(res.data);
      });
  }

  submit() {
    this.form.controls.usuario.setValue(this.form.controls.usuario.value.trim().toLowerCase());
    if (this.form.invalid) {
      this.form.markAllAsTouched();

      return;
    }

    this.loading.set(true);

    this.userService
      .create(this.form.getRawValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);

          Swal.fire({
            icon: 'success',
            title: 'Usuario creado',
            text: `El usuario ${this.form.controls.nombre.value} fue creado correctamente.`,
            confirmButtonText: 'Aceptar',
          });

          this.dialogRef.close(true);
        },

        error: (err) => {
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: err.error?.message ?? 'No fue posible guardar el usuario.',
          });

          this.loading.set(false);
        },
      });
  }

  cancel(): void {
    this.dialogRef.close(false);
  }
}
