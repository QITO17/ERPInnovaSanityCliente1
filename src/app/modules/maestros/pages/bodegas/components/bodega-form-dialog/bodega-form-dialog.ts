import { Component, inject } from '@angular/core';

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

import Swal from 'sweetalert2';

import { BodegaService } from '../../services/bodega';

import {
  Bodega,
  CreateBodega,
  UpdateBodega
} from '../../models/bodega.model';

@Component({
  selector: 'app-bodega-form-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './bodega-form-dialog.html',
  styleUrl: './bodega-form-dialog.scss'
})
export class BodegaFormDialogComponent {

  private readonly fb = inject(FormBuilder);

  private readonly dialogRef =
    inject(MatDialogRef<BodegaFormDialogComponent>);

  private readonly service =
    inject(BodegaService);

  readonly bodega =
    inject<Bodega | null>(MAT_DIALOG_DATA);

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
        Validators.minLength(2),
        Validators.maxLength(50)
      ]
    ],

    descripcion: [
      '',
      [
        Validators.maxLength(500)
      ]
    ],

    direccion: [
      '',
      [
        Validators.maxLength(250)
      ]
    ],

    // responsableId: [
    //   '',
    //   []
    // ],

    estado: [true, [Validators.required]],

    esBodegaPtDefault: [false, []]
  });

  get editando(): boolean {
    return !!this.bodega;
  }

  ngOnInit(): void {

    this.form.controls.estado.valueChanges.subscribe((estado) => {
      if (!estado) {
        this.form.controls.esBodegaPtDefault.setValue(false);
      }
    });

    if (!this.bodega) {
      return;
    }

    this.form.patchValue({
      codigo: this.bodega.codigo,
      nombre: this.bodega.nombre,
      tipo: this.bodega.tipo,
      descripcion: this.bodega.descripcion ?? '',
      direccion: this.bodega.direccion ?? '',
      // responsableId: this.bodega.responsableId ?? '',
      estado: this.bodega.estado,
      esBodegaPtDefault: this.bodega.esBodegaPtDefault
    });
  }

  guardar(): void {

    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    this.loading = true;

    const formValue = this.form.getRawValue();

    const body: CreateBodega = {
      codigo: formValue.codigo.trim(),
      nombre: formValue.nombre.trim(),
      tipo: formValue.tipo.trim(),
      descripcion: formValue.descripcion.trim(),
      direccion: formValue.direccion.trim(),
      // responsableId:
      //   formValue.responsableId.trim() || null,
      estado: formValue.estado,
      esBodegaPtDefault: formValue.esBodegaPtDefault
    };

    if (this.editando) {

      const updateBody: UpdateBodega = {
        codigo: body.codigo,
        nombre: body.nombre,
        tipo: body.tipo,
        descripcion: body.descripcion,
        direccion: body.direccion,
        // responsableId: body.responsableId,
        estado: body.estado,
        esBodegaPtDefault: body.esBodegaPtDefault
      };

      this.service
        .update(
          this.bodega!.id,
          updateBody
        )
        .subscribe({
          next: (response) => {

            this.loading = false;

            Swal.fire({
              title: 'Bodega actualizada',
              text: response.message,
              icon: 'success',
              timer: 1800,
              showConfirmButton: false
            });

            this.dialogRef.close(true);
          },

          error: (error) => {

            this.loading = false;

            Swal.fire({
              title: 'Error',
              text:
                error?.error?.message ??
                'No fue posible actualizar la bodega.',
              icon: 'error'
            });
          }
        });

      return;
    }

    this.service
      .create(body)
      .subscribe({
        next: (response) => {

          this.loading = false;

          Swal.fire({
            title: 'Bodega creada',
            text: response.message,
            icon: 'success',
            timer: 1800,
            showConfirmButton: false
          });

          this.dialogRef.close(true);
        },

        error: (error) => {

          this.loading = false;

          Swal.fire({
            title: 'Error',
            text:
              error?.error?.message ??
              'No fue posible crear la bodega.',
            icon: 'error'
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
