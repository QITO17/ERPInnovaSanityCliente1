import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  CriterioInspeccion,
  NivelSeveridad,
  TipoAccion,
  TipoCampo,
} from '../../models/calidad.models';

export interface CriterioDialogData {
  criterio?: CriterioInspeccion;
  tiposCampo: TipoCampo[];
  severidades: NivelSeveridad[];
  tiposAccion: TipoAccion[];
}

@Component({
  selector: 'app-criterio-dialog',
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
  template: `
    <h2 mat-dialog-title>{{ data.criterio ? 'Editar criterio' : 'Nuevo criterio' }}</h2>

    <mat-dialog-content>
      <p class="intro">
        Define una pregunta reutilizable. Sus acciones serán la única fuente para decidir si se
        exige observación, evidencia o una acción correctiva.
      </p>

      <form [formGroup]="form" class="grid">
        <mat-form-field appearance="outline" class="full">
          <mat-label>Nombre del criterio</mat-label>
          <input matInput formControlName="nombre" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full">
          <mat-label>Pregunta que verá el inspector</mat-label>
          <textarea matInput rows="3" formControlName="pregunta"></textarea>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Forma de responder</mat-label>
          <mat-select formControlName="tipoCampoId">
            @for (tipo of data.tiposCampo; track tipo.id) {
              <mat-option [value]="tipo.id">{{ tipo.nombre }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Respuesta que cumple</mat-label>
          <mat-select formControlName="resultadoEsperado">
            <mat-option value="CUMPLE">Sí / Cumple</mat-option>
            <mat-option value="NO_CUMPLE">No / No cumple</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Severidad si no cumple</mat-label>
          <mat-select formControlName="nivelSeveridadId">
            @for (nivel of data.severidades; track nivel.id) {
              <mat-option [value]="nivel.id">{{ nivel.nombre }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full">
          <mat-label>Mensaje cuando no cumple</mat-label>
          <textarea matInput rows="2" formControlName="mensajeIncumplimiento"></textarea>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full">
          <mat-label>Acciones al detectar incumplimiento</mat-label>
          <mat-select multiple formControlName="tipoAccionIds">
            @for (accion of data.tiposAccion; track accion.id) {
              <mat-option [value]="accion.id">{{ accion.nombre }}</mat-option>
            }
          </mat-select>
          <mat-hint>
            Selecciona EXIGIR_OBSERVACION o EXIGIR_EVIDENCIA cuando sean obligatorias.
          </mat-hint>
        </mat-form-field>

        <mat-checkbox formControlName="estado" class="full">Criterio activo</mat-checkbox>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button color="primary" (click)="guardar()">Guardar criterio</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .intro {
        margin-top: 0;
        color: #666;
      }

      .grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px 14px;
        min-width: min(720px, 80vw);
      }

      .full {
        grid-column: 1 / -1;
      }

      @media (max-width: 650px) {
        .grid {
          grid-template-columns: 1fr;
          min-width: 0;
        }

        .full {
          grid-column: 1;
        }
      }
    `,
  ],
})
export class CriterioDialogComponent {
  readonly data = inject<CriterioDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<CriterioDialogComponent>);
  private readonly fb = inject(FormBuilder);
  readonly form = this.fb.group({
    nombre: [this.data.criterio?.nombre ?? '', [Validators.required, Validators.minLength(2)]],
    pregunta: [this.data.criterio?.pregunta ?? '', [Validators.required, Validators.minLength(2)]],
    tipoCampoId: [this.data.criterio?.tipoCampoId ?? '', Validators.required],
    resultadoEsperado: [this.data.criterio?.resultadoEsperado ?? 'CUMPLE', Validators.required],
    nivelSeveridadId: [this.data.criterio?.nivelSeveridadId ?? '', Validators.required],
    mensajeIncumplimiento: [this.data.criterio?.mensajeIncumplimiento ?? ''],
    tipoAccionIds: [
      (this.data.criterio?.acciones ?? []).filter((a) => a.estado).map((a) => a.tipoAccionId),
    ],
    estado: [this.data.criterio?.estado ?? true],
  });

  guardar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    const codigo = this.data.criterio?.codigo || this.codigoDesde(value.nombre || 'CRITERIO');
    this.ref.close({
      ...value,
      codigo,
      nombre: value.nombre?.trim(),
      pregunta: value.pregunta?.trim(),
      mensajeIncumplimiento: value.mensajeIncumplimiento?.trim() || null,
    });
  }

  private codigoDesde(nombre: string): string {
    return (
      nombre
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 80) || 'CRITERIO'
    );
  }
}
