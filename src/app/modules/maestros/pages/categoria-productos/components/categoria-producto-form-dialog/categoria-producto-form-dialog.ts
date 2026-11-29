import { Component, inject, signal } from '@angular/core';

import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { CommonModule } from '@angular/common';

import { finalize } from 'rxjs';

import { CategoriaProductoService } from '../../services/categoria-producto';

import {
  CategoriaProducto,
  CrearCategoriaProductoDto,
  ClasificacionMp,
} from '../../models/categoria-producto.model';

@Component({
  selector: 'app-categoria-producto-form-dialog',
  standalone: true,

  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],

  templateUrl: './categoria-producto-form-dialog.html',
  styleUrl: './categoria-producto-form-dialog.scss',
})
export class CategoriaProductoFormDialogComponent {
  private readonly fb = inject(FormBuilder);

  private readonly dialogRef = inject(MatDialogRef<CategoriaProductoFormDialogComponent>);

  private readonly service = inject(CategoriaProductoService);

  readonly categoria = inject<CategoriaProducto | null>(MAT_DIALOG_DATA);

  readonly loading = signal(false);
  readonly erroresGuardado = signal<string[]>([]);

  readonly clasificacionesMp = [
    {
      value: 'PERECEDERA' as ClasificacionMp,
      label: 'Materia prima perecedera',
    },
    {
      value: 'NO_PERECEDERA' as ClasificacionMp,
      label: 'Materia prima no perecedera',
    },
  ];

  readonly form = this.fb.nonNullable.group({
    nombre: [
      '',
      [
        Validators.required,
        (control: AbstractControl) =>
          !control.value || control.value.trim().length >= 2 ? null : { minlength: true },
        Validators.maxLength(150),
      ],
    ],

    descripcion: [null as string | null, [Validators.maxLength(500)]],

    clasificacionMp: ['NO_PERECEDERA' as ClasificacionMp, [Validators.required]],

    estado: [true, [Validators.required]],
  });

  get editando(): boolean {
    return !!this.categoria;
  }

  ngOnInit(): void {
    if (!this.categoria) {
      return;
    }

    this.form.patchValue({
      nombre: this.categoria.nombre,

      descripcion: this.categoria.descripcion ?? null,

      clasificacionMp: this.categoria.clasificacionMp,

      estado: this.categoria.estado,
    });
  }

  guardar(): void {
    this.form.markAllAsTouched();

    if (this.form.invalid || this.loading()) {
      return;
    }

    this.loading.set(true);
    this.erroresGuardado.set([]);

    const formValue = this.form.getRawValue();

    const body: CrearCategoriaProductoDto = {
      nombre: formValue.nombre.trim(),

      descripcion: formValue.descripcion ? formValue.descripcion.trim() : null,

      clasificacionMp: formValue.clasificacionMp,

      estado: formValue.estado,
    };

    const request = this.editando
      ? this.service.update(this.categoria!.id, body)
      : this.service.create(body);
    this.form.disable({ emitEvent: false });
    request
      .pipe(
        finalize(() => {
          this.loading.set(false);
          this.form.enable({ emitEvent: false });
        }),
      )
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (error) => {
          const detalles = Array.isArray(error?.error?.errors)
            ? error.error.errors
                .map((e: { msg?: string }) => e.msg)
                .filter((m: unknown): m is string => typeof m === 'string')
            : [];
          this.erroresGuardado.set([
            ...new Set<string>([
              error?.error?.message ||
                (error?.status === 0
                  ? 'No hay conexión con el servidor. Intenta guardar de nuevo.'
                  : 'No fue posible guardar la categoría.'),
              ...detalles,
            ]),
          ]);
        },
      });
  }

  cerrar(): void {
    if (this.loading()) return;
    this.dialogRef.close(false);
  }
}
