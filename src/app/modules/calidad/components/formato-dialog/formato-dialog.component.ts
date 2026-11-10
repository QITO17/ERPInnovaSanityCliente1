import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { FormatoCalidad, ProgramaCalidad, TipoInspeccion } from '../../models/calidad.models';

export interface FormatoDialogData {
  formato?: FormatoCalidad;
  tipos: TipoInspeccion[];
  programas: ProgramaCalidad[];
}
@Component({
  selector: 'app-formato-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `<h2 mat-dialog-title>{{ data.formato ? 'Editar' : 'Nuevo' }} formato</h2>
    <mat-dialog-content
      ><form class="grid" [formGroup]="form">
        <mat-form-field appearance="outline">
          <mat-label>Código</mat-label>
          <input matInput formControlName="codigo" maxlength="30" placeholder="Ej. F-CAL-001" />
          @if (form.controls.codigo.hasError('required')) {
            <mat-error>El código es obligatorio.</mat-error>
          } @else if (form.controls.codigo.invalid) {
            <mat-error
              >Usa entre 2 y 30 caracteres: mayúsculas, números, guiones o guiones bajos.</mat-error
            >
          }
        </mat-form-field>
        <mat-form-field appearance="outline"
          ><mat-label>Nombre</mat-label><input matInput formControlName="nombre"
        /></mat-form-field>
        <mat-form-field appearance="outline" class="full"
          ><mat-label>Tipo de inspección</mat-label
          ><mat-select formControlName="tipoInspeccionId">
            @for (t of data.tipos; track t.id) {
              <mat-option [value]="t.id">{{ t.nombre }}</mat-option>
            }
          </mat-select></mat-form-field
        >
        <mat-form-field appearance="outline" class="full"
          ><mat-label>Programa</mat-label
          ><mat-select formControlName="programaId"
            ><mat-option [value]="null">Sin programa</mat-option>
            @for (programa of programasDisponibles; track programa.id) {
              <mat-option [value]="programa.id"
                >{{ programa.nombre
                }}{{ programa.estado ? '' : ' (Inactivo · histórico)' }}</mat-option
              >
            }</mat-select
          ><mat-hint>Opcional</mat-hint></mat-form-field
        >
        <mat-form-field appearance="outline" class="full"
          ><mat-label>Descripción</mat-label
          ><textarea matInput rows="3" formControlName="descripcion"></textarea>
        </mat-form-field>
        <mat-checkbox formControlName="estado">Activo</mat-checkbox>
      </form></mat-dialog-content
    ><mat-dialog-actions align="end"
      ><button mat-button mat-dialog-close>Cancelar</button
      ><button mat-flat-button color="primary" (click)="guardar()">
        Guardar
      </button></mat-dialog-actions
    >`,
  styles: [
    `
      .grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px 16px;
        min-width: 0;
        padding-top: 8px;
      }
      .full {
        grid-column: 1/-1;
      }
      @media (max-width: 700px) {
        .grid {
          min-width: 0;
          grid-template-columns: 1fr;
        }
        .full {
          grid-column: auto;
        }
      }
    `,
  ],
})
export class FormatoDialogComponent {
  readonly data = inject<FormatoDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<FormatoDialogComponent>);
  private readonly fb = inject(FormBuilder);
  readonly form = this.fb.group({
    codigo: [
      this.data.formato?.codigo ?? '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(30),
        Validators.pattern(/^[A-Z0-9_-]+$/),
      ],
    ],
    nombre: [this.data.formato?.nombre ?? '', [Validators.required, Validators.minLength(2)]],
    descripcion: [this.data.formato?.descripcion ?? ''],
    tipoInspeccionId: [this.data.formato?.tipoInspeccionId ?? '', Validators.required],
    programaId: [this.data.formato?.programaId ?? (null as string | null)],
    estado: [this.data.formato?.estado ?? true],
  });
  get programasDisponibles(): ProgramaCalidad[] {
    return this.data.programas.filter(
      (programa) => programa.estado || programa.id === this.data.formato?.programaId,
    );
  }
  guardar(): void {
    this.form.controls.codigo.setValue(this.form.controls.codigo.value?.trim() ?? '');
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const b = this.form.getRawValue();
    this.ref.close({
      ...b,
      descripcion: b.descripcion?.trim() || null,
    });
  }
}
