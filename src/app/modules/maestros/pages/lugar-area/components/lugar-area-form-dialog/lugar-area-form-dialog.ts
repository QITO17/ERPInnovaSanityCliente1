import { Component, inject, OnInit } from '@angular/core';

import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';

import Swal from 'sweetalert2';

import { LugarAreaService } from '../../services/lugar-area';

import {
  LugarArea,
  CreateLugarArea,
  UpdateLugarArea
} from '../../models/lugar-area.model';

@Component({
  selector: 'app-lugar-area-form-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule
  ],
  templateUrl: './lugar-area-form-dialog.html',
  styleUrl: './lugar-area-form-dialog.scss'
})
export class LugarAreaFormDialog implements OnInit {

  private readonly fb = inject(FormBuilder);

  private readonly dialogRef =
    inject(MatDialogRef<LugarAreaFormDialog>);

  private readonly service =
    inject(LugarAreaService);

  readonly lugar =
    inject<LugarArea | null>(MAT_DIALOG_DATA);

  loading = false;

  readonly form = this.fb.nonNullable.group({

    codigo: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(50)
      ]
    ],

    nombre: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(150)
      ]
    ],

    tipo: [
      '',
      [
        Validators.required,
        Validators.maxLength(50)
      ]
    ],

    descripcion: [
      '',
      [
        Validators.maxLength(500)
      ]
    ],

    estado: [
      true,
      [
        Validators.required
      ]
    ]

  });

  get editando(): boolean {
    return !!this.lugar;
  }

  ngOnInit(): void {

    if (!this.lugar) {
      return;
    }

    this.form.patchValue({

      codigo: this.lugar.codigo,

      nombre: this.lugar.nombre,

      tipo: this.lugar.tipo,

      descripcion: this.lugar.descripcion ?? '',

      estado: this.lugar.estado

    });
  }

  guardar(): void {
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    this.loading = true;

    const value = this.form.getRawValue();

    const body: CreateLugarArea = {
      codigo: value.codigo.trim(),
      nombre: value.nombre.trim(),
      tipo: value.tipo.trim(),
      descripcion: value.descripcion.trim(),
      estado: value.estado
    };

    const request = this.editando
      ? this.service.update(
        this.lugar!.id,
        body as UpdateLugarArea
      )
      : this.service.create(body);

    request.subscribe({
      next: response => {

        queueMicrotask(() => {
          this.loading = false;

          Swal.fire({
            title: this.editando
              ? 'Lugar actualizado'
              : 'Lugar creado',

            text: response.message,

            icon: 'success',

            timer: 1800,

            showConfirmButton: false
          });

          this.dialogRef.close(true);
        });

      },

      error: error => {

        queueMicrotask(() => {
          this.loading = false;

          Swal.fire({
            title: 'Error',

            text:
              error?.error?.message ??
              'No fue posible guardar el lugar.',

            icon: 'error'
          });
        });

      }
    });
  }

  cancelar(): void {

    if (this.loading) {
      return;
    }

    this.dialogRef.close(false);
  }
}