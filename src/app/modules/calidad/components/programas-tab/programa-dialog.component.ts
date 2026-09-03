import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ProgramaCalidad } from '../../models/calidad.models';

export interface ProgramaDialogData {
  programa?: ProgramaCalidad;
}
export interface ProgramaDialogResult {
  datos: Pick<ProgramaCalidad, 'nombre' | 'descripcion' | 'estado'>;
  archivo: File | null;
}

@Component({
  selector: 'app-programa-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  template: `<h2 mat-dialog-title>{{ data.programa ? 'Editar' : 'Nuevo' }} programa</h2>
    <mat-dialog-content
      ><form [formGroup]="form" class="form">
        <mat-form-field appearance="outline"
          ><mat-label>Nombre</mat-label><input matInput formControlName="nombre" /><mat-error
            >Ingresa un nombre válido.</mat-error
          ></mat-form-field
        >
        <mat-form-field appearance="outline"
          ><mat-label>Descripción</mat-label
          ><textarea matInput rows="4" formControlName="descripcion"></textarea
          ><mat-hint align="end"
            >{{ form.controls.descripcion.value?.length || 0 }}/500</mat-hint
          ></mat-form-field
        >
        <label class="file"
          ><span>Documento PDF {{ data.programa?.archivoPdf ? '(reemplazar)' : '(opcional)' }}</span
          ><input
            type="file"
            accept="application/pdf,.pdf"
            (change)="seleccionar($event)"
          /><small>{{
            archivo?.name ||
              (data.programa?.archivoPdf
                ? 'Se conservará el PDF actual.'
                : 'Selecciona un archivo PDF de máximo 10 MB.')
          }}</small>
          @if (errorArchivo) {
            <b><mat-icon>error</mat-icon>{{ errorArchivo }}</b>
          }
        </label>
        <mat-checkbox formControlName="estado">Programa activo</mat-checkbox>
      </form></mat-dialog-content
    >
    <mat-dialog-actions align="end"
      ><button mat-button mat-dialog-close>Cancelar</button
      ><button mat-flat-button color="primary" (click)="guardar()">
        Guardar
      </button></mat-dialog-actions
    >`,
  styles: [
    `
      .form {
        display: grid;
        gap: 10px;
        min-width: 560px;
        padding-top: 8px;
      }
      .file {
        display: grid;
        gap: 7px;
        padding: 14px;
        border: 1px solid #ccc;
        border-radius: 10px;
      }
      .file > span {
        font-weight: 700;
      }
      .file small {
        color: #666;
      }
      .file b {
        display: flex;
        align-items: center;
        gap: 5px;
        color: #b22d2a;
      }
      .file mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
      @media (max-width: 650px) {
        .form {
          min-width: 0;
        }
      }
    `,
  ],
})
export class ProgramaDialogComponent {
  readonly data = inject<ProgramaDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<ProgramaDialogComponent>);
  private readonly fb = inject(FormBuilder);
  archivo: File | null = null;
  errorArchivo = '';
  readonly form = this.fb.group({
    nombre: [
      this.data.programa?.nombre ?? '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(100)],
    ],
    descripcion: [this.data.programa?.descripcion ?? '', Validators.maxLength(500)],
    estado: [this.data.programa?.estado ?? true],
  });

  seleccionar(evento: Event): void {
    const archivo = (evento.target as HTMLInputElement).files?.[0] ?? null;
    this.errorArchivo = '';
    this.archivo = null;
    if (!archivo) return;
    if (archivo.type !== 'application/pdf' && !archivo.name.toLowerCase().endsWith('.pdf')) {
      this.errorArchivo = 'Solo se permiten archivos PDF.';
      return;
    }
    if (archivo.size > 10 * 1024 * 1024) {
      this.errorArchivo = 'El PDF no puede superar 10 MB.';
      return;
    }
    this.archivo = archivo;
  }

  guardar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.errorArchivo) return;
    const valor = this.form.getRawValue();
    this.ref.close({
      datos: {
        nombre: valor.nombre!.trim(),
        descripcion: valor.descripcion?.trim() || null,
        estado: valor.estado ?? true,
      },
      archivo: this.archivo,
    } satisfies ProgramaDialogResult);
  }
}
