import { ChangeDetectorRef, Component, Inject, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { PermissionsService } from '../../../permissions/services/permissions.service';
import { RolesService } from '../../../roles/services/roles.service';
import Swal from 'sweetalert2';

interface Permission {
  id: string;
  nombre: string;
  codigo?: string;
  descripcion?: string;
  estado?: boolean;
}

interface Role {
  id?: string;
  nombre: string;
  descripcion: string;
  estado: boolean;
  permisos?: Permission[];
}

interface RoleDialogData {
  role?: Role;
}

@Component({
  selector: 'app-role-form-dialog',
  standalone: true,
  templateUrl: './role-form-dialog.html',
  styleUrl: './role-form-dialog.scss',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
  ],
})
export class RoleFormDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly permissionsService = inject(PermissionsService);
  private readonly rolesService = inject(RolesService);
  private readonly dialogRef = inject(MatDialogRef<RoleFormDialogComponent>);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly role: Role | null;

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    descripcion: ['', [Validators.required, Validators.maxLength(500)]],
    estado: [true],
  });

  permissions: Permission[] = [];
  selectedPermissionIds = new Set<string>();
  permissionModules: string[] = [];
  readonly busquedaPermisos = signal('');

  private moduloPermiso(permission: Permission): string {
    const codigo = permission.codigo?.trim();
    return codigo ? codigo.split('.')[0].trim() || 'General' : 'General';
  }

  private normalizarBusqueda(valor: string): string {
    return valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  get modulosVisibles(): string[] {
    return this.permissionModules.filter((modulo) => this.getPermissionsByModule(modulo).length);
  }

  loadingPermissions = false;
  saving = false;

  constructor(@Inject(MAT_DIALOG_DATA) data: RoleDialogData) {
    this.role = data?.role ?? null;
    this.initialize();
  }

  private initialize(): void {
    if (this.role) {
      this.form.patchValue({
        nombre: this.role.nombre,
        descripcion: this.role.descripcion,
        estado: this.role.estado,
      });
    }

    this.loadPermissions();
  }

  private loadPermissions(): void {
    this.loadingPermissions = true;

    this.permissionsService.getAll().subscribe({
      next: (response) => {
        this.permissions = response.data ?? [];
        this.buildPermissionModules();

        if (this.role) {
          this.loadRolePermissions();
        }
      },
      error: (error) => {
        console.error('Error cargando permisos:', error);

        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.error?.message || 'No fue posible cargar los permisos.',
        });
      },
      complete: () => {
        this.loadingPermissions = false;
        this.cdr.detectChanges();
      },
    });
  }

  private buildPermissionModules(): void {
    this.permissionModules = [
      ...new Set(this.permissions.map((permission) => this.moduloPermiso(permission))),
    ].sort();
  }

  private loadRolePermissions(): void {
    if (!this.role?.permisos) return;

    this.selectedPermissionIds.clear();

    for (const permission of this.role.permisos) {
      if (permission?.id) {
        this.selectedPermissionIds.add(permission.id);
      }
    }
  }

  getPermissionsByModule(modulo: string): Permission[] {
    const terminos = this.normalizarBusqueda(this.busquedaPermisos()).split(/\s+/).filter(Boolean);
    return this.permissions.filter((permission) => {
      if (this.moduloPermiso(permission) !== modulo) return false;
      const texto = this.normalizarBusqueda(
        [permission.nombre, permission.codigo, permission.descripcion, modulo]
          .filter(Boolean)
          .join(' '),
      );
      return terminos.every((termino) => texto.includes(termino));
    });
  }

  isPermissionSelected(permissionId: string): boolean {
    return this.selectedPermissionIds.has(permissionId);
  }

  togglePermission(permissionId: string, checked: boolean): void {
    if (checked) {
      this.selectedPermissionIds.add(permissionId);
    } else {
      this.selectedPermissionIds.delete(permissionId);
    }
  }

  areAllModulePermissionsSelected(modulo: string): boolean {
    const modulePermissions = this.getPermissionsByModule(modulo);

    if (!modulePermissions.length) return false;

    return modulePermissions.every((permission) => this.selectedPermissionIds.has(permission.id));
  }

  selectAllModulePermissions(modulo: string, checked: boolean): void {
    const modulePermissions = this.getPermissionsByModule(modulo);

    for (const permission of modulePermissions) {
      if (checked) {
        this.selectedPermissionIds.add(permission.id);
      } else {
        this.selectedPermissionIds.delete(permission.id);
      }
    }
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;

    const formValue = this.form.getRawValue();

    const body = {
      nombre: formValue.nombre.trim(),
      descripcion: formValue.descripcion.trim(),
      permisos: Array.from(this.selectedPermissionIds),
    };

    if (!this.role) {
      this.rolesService.create(body).subscribe({
        next: (response) => {
          Swal.fire({
            icon: 'success',
            title: 'Rol creado',
            text: response.message || 'El rol fue creado correctamente.',
            confirmButtonText: 'Aceptar',
          }).then(() => {
            this.dialogRef.close(response.data);
          });
        },
        error: () => {
          this.saving = false;
        },
      });

      return;
    }

    this.rolesService.update(this.role.id!, body).subscribe({
      next: (response) => {
        this.dialogRef.close(response.data);
        Swal.fire({
          icon: 'success',
          title: 'Rol actualizado',
          text: response.message || 'El rol fue actualizado correctamente.',
          confirmButtonText: 'Aceptar',
        }).then(() => {
          this.dialogRef.close(response.data);
        });
      },
      error: () => {
        this.saving = false;
      },
    });
  }

  close(): void {
    if (this.saving) return;
    this.dialogRef.close();
  }
}
