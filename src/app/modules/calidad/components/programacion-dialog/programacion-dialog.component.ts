import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { FormatoCalidad, ProgramacionFormato } from '../../models/calidad.models';

interface ProgramacionDialogData {
  formato: FormatoCalidad;
  programacion?: ProgramacionFormato;
}

@Component({
  selector: 'app-programacion-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
  ],
  template: `
    <h2 mat-dialog-title>Programar formato</h2>
    <mat-dialog-content>
      <p class="formato">
        <strong>{{ data.formato.nombre }}</strong>
      </p>
      <form [formGroup]="form" class="grid">
        <mat-form-field appearance="outline">
          <mat-label>Fecha inicio</mat-label>
          <input matInput type="date" formControlName="fechaInicio" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Fecha fin (opcional)</mat-label>
          <input matInput type="date" formControlName="fechaFin" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full">
          <mat-label>Hora sugerida</mat-label>
          <input matInput type="time" formControlName="horaProgramada" />
        </mat-form-field>
        <fieldset class="full">
          <legend>Días de ejecución</legend>
          <div class="dias">
            @for (dia of dias; track dia.valor) {
              <mat-checkbox
                [checked]="seleccionados.has(dia.valor)"
                (change)="alternar(dia.valor, $event.checked)"
              >
                {{ dia.nombre }}
              </mat-checkbox>
            }
          </div>
          @if (!seleccionados.size) {
            <small>Selecciona al menos un día.</small>
          }
        </fieldset>
        <mat-slide-toggle class="full" formControlName="activo"
          >Programación activa</mat-slide-toggle
        >
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button color="primary" (click)="guardar()">Guardar programación</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .formato {
        margin: 0 0 18px;
        color: #555;
      }
      .grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px 16px;
        min-width: 620px;
      }
      .full {
        grid-column: 1/-1;
      }
      fieldset {
        border: 1px solid #ddd;
        border-radius: 8px;
        padding: 12px 16px;
      }
      legend {
        color: #555;
        padding: 0 6px;
      }
      .dias {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 8px;
      }
      small {
        display: block;
        color: #c53633;
        margin-top: 8px;
      }
      @media (max-width: 700px) {
        .grid {
          min-width: 0;
          grid-template-columns: 1fr;
        }
        .full {
          grid-column: auto;
        }
        .dias {
          grid-template-columns: 1fr 1fr;
        }
      }
    `,
  ],
})
export class ProgramacionDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly ref = inject(MatDialogRef<ProgramacionDialogComponent>);
  readonly data = inject<ProgramacionDialogData>(MAT_DIALOG_DATA);
  readonly dias = [
    { valor: 1, nombre: 'Lunes' },
    { valor: 2, nombre: 'Martes' },
    { valor: 3, nombre: 'Miércoles' },
    { valor: 4, nombre: 'Jueves' },
    { valor: 5, nombre: 'Viernes' },
    { valor: 6, nombre: 'Sábado' },
    { valor: 7, nombre: 'Domingo' },
  ];
  readonly seleccionados = new Set(
    this.data.programacion?.dias.map((dia) => dia.diaSemana) ?? [1, 2, 3, 4, 5, 6],
  );
  readonly form = this.fb.group({
    fechaInicio: [
      this.data.programacion?.fechaInicio ?? new Date().toISOString().slice(0, 10),
      Validators.required,
    ],
    fechaFin: [this.data.programacion?.fechaFin ?? ''],
    horaProgramada: [this.data.programacion?.horaProgramada?.slice(0, 5) ?? ''],
    activo: [this.data.programacion?.activo ?? true],
  });

  alternar(dia: number, activo: boolean): void {
    activo ? this.seleccionados.add(dia) : this.seleccionados.delete(dia);
  }

  guardar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || !this.seleccionados.size) return;
    const valor = this.form.getRawValue();
    if (valor.fechaFin && valor.fechaFin < valor.fechaInicio!) {
      this.form.controls.fechaFin.setErrors({ rango: true });
      return;
    }
    this.ref.close({
      fechaInicio: valor.fechaInicio!,
      fechaFin: valor.fechaFin || null,
      horaProgramada: valor.horaProgramada || null,
      activo: valor.activo ?? true,
      dias: [...this.seleccionados].sort((a, b) => a - b),
    });
  }
}
