import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { finalize } from 'rxjs';
import { Existencia, InventarioService, mensajeError } from './inventario.service';

const CANTIDAD = /^\d{1,12}(\.\d{1,3})?$/;

@Component({
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
  ],
  template: `
    <h2 mat-dialog-title>Configurar nivel de stock</h2>
    <mat-dialog-content>
      <p>
        <strong>{{ data.codigo }} · {{ data.nombre }}</strong>
      </p>
      <p>{{ data.bodega }} · {{ data.unidad }}</p>
      <form id="configuracion-stock-form" [formGroup]="form" (ngSubmit)="guardar()">
        <div class="fields">
          <mat-form-field appearance="outline"
            ><mat-label>Stock mínimo</mat-label
            ><input matInput inputmode="decimal" formControlName="stockMinimo" /><mat-error
              >Use un valor positivo o cero, con máximo 3 decimales.</mat-error
            ></mat-form-field
          >
          <mat-form-field appearance="outline"
            ><mat-label>Punto de reorden</mat-label
            ><input matInput inputmode="decimal" formControlName="puntoReorden" /><mat-error
              >Debe ser igual o superior al stock mínimo.</mat-error
            ></mat-form-field
          >
          <mat-form-field appearance="outline"
            ><mat-label>Stock máximo (opcional)</mat-label
            ><input matInput inputmode="decimal" formControlName="stockMaximo" /><mat-error
              >Debe ser igual o superior al punto de reorden.</mat-error
            ></mat-form-field
          >
          <mat-slide-toggle formControlName="activo">Configuración activa</mat-slide-toggle>
        </div>
        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
        }
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [disabled]="saving()" (click)="ref.close()">Cancelar</button>
      <button mat-flat-button type="submit" form="configuracion-stock-form" [disabled]="saving()">
        {{ saving() ? 'Guardando…' : 'Guardar' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .fields {
        display: grid;
        gap: 12px;
        min-width: min(520px, 75vw);
        padding-top: 8px;
      }
      .error {
        color: #a92323;
        background: #fff1f1;
        padding: 10px;
        border-radius: 6px;
      }
    `,
  ],
})
export class ConfiguracionStockDialog {
  readonly data = inject<Existencia>(MAT_DIALOG_DATA);
  readonly ref = inject(MatDialogRef<ConfiguracionStockDialog>);
  private readonly api = inject(InventarioService);
  private readonly fb = inject(FormBuilder);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly form = this.fb.nonNullable.group({
    stockMinimo: [this.data.stockMinimo ?? '', [Validators.required, Validators.pattern(CANTIDAD)]],
    puntoReorden: [
      this.data.puntoReorden ?? '',
      [Validators.required, Validators.pattern(CANTIDAD)],
    ],
    stockMaximo: [this.data.stockMaximo ?? '', [Validators.pattern(CANTIDAD)]],
    activo: [this.data.estadoStock !== 'SIN_CONFIGURAR'],
  });

  guardar() {
    this.form.markAllAsTouched();
    const value = this.form.getRawValue();
    const minimo = Number(value.stockMinimo);
    const reorden = Number(value.puntoReorden);
    const maximo = value.stockMaximo === '' ? null : Number(value.stockMaximo);
    if (this.form.invalid || reorden < minimo || (maximo !== null && maximo < reorden)) {
      this.error.set('Revise los niveles: mínimo ≤ punto de reorden ≤ máximo.');
      return;
    }
    this.error.set('');
    this.saving.set(true);
    this.api
      .guardarConfiguracionStock(this.data.productoId, this.data.bodegaId, {
        stockMinimo: value.stockMinimo,
        puntoReorden: value.puntoReorden,
        stockMaximo: value.stockMaximo || null,
        activo: value.activo,
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => this.ref.close(true),
        error: async (error) => this.error.set(await mensajeError(error)),
      });
  }
}
