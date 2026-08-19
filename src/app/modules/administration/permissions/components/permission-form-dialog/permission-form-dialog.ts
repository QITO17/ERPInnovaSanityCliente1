import { Component, inject } from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';

import Swal from 'sweetalert2';

import { Permission } from '../../models/permission.model';
import { PermissionsService } from '../../services/permissions.service';

@Component({
  selector: 'app-permission-form-dialog',
  standalone: true,
  templateUrl: './permission-form-dialog.html',
  styleUrl: './permission-form-dialog.scss',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule
  ]
})
export class PermissionFormDialogComponent {

  private readonly fb = inject(FormBuilder);

  private readonly service = inject(PermissionsService);

  private readonly dialogRef =
    inject(MatDialogRef<PermissionFormDialogComponent>);

  readonly permission = inject<Permission | null>(
    MAT_DIALOG_DATA,
    { optional: true }
  );

  readonly modules = [

    'Usuarios',

    'Roles',

    'Permisos',

    'Menús',

    'Inventario',

    'Producción',

    'Recepción',

    'Reportes',

    'Maestros'

  ];

  form = this.fb.nonNullable.group({

    nombre: ['', Validators.required],

    descripcion: [''],

    modulo: ['', Validators.required]

  });

  ngOnInit(): void {

    if (!this.permission) return;

    this.form.patchValue({

      nombre: this.permission.nombre,

      descripcion: this.permission.descripcion,

      modulo: this.permission.modulo

    });

  }

  save(): void {

    if (this.form.invalid) {

      this.form.markAllAsTouched();

      return;

    }

    const request = this.permission

      ? this.service.update(this.permission.id, this.form.getRawValue())

      : this.service.create(this.form.getRawValue());

    request.subscribe({

      next: (resp) => {

        Swal.fire({

          icon: 'success',

          title: this.permission
            ? 'Permiso actualizado'
            : 'Permiso creado',

          text: resp.message,

          timer: 1800,

          showConfirmButton: false

        });

        this.dialogRef.close(true);

      }

    });

  }

  close(): void {

    this.dialogRef.close(false);

  }

} 