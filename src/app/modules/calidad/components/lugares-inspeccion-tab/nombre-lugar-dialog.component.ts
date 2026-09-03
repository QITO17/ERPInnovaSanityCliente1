import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface NombreLugarDialogData {
  titulo: string;
  etiqueta: string;
  nombre?: string;
}

@Component({
  selector: 'app-nombre-lugar-dialog',
  standalone: true,
  imports: [FormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>{{ data.titulo }}</h2>
    <mat-dialog-content>
      <mat-form-field appearance="outline">
        <mat-label>{{ data.etiqueta }}</mat-label>
        <input matInput maxlength="100" [(ngModel)]="nombre" (keyup.enter)="guardar()" />
        <mat-hint align="end">{{ nombre.length }}/100</mat-hint>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="ref.close()">Cancelar</button>
      <button
        mat-flat-button
        color="primary"
        type="button"
        [disabled]="nombre.trim().length < 2"
        (click)="guardar()"
      >
        Guardar
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    mat-form-field {
      width: 100%;
      margin-top: 8px;
    }
  `,
})
export class NombreLugarDialogComponent {
  readonly data = inject<NombreLugarDialogData>(MAT_DIALOG_DATA);
  readonly ref = inject(MatDialogRef<NombreLugarDialogComponent>);
  nombre = this.data.nombre ?? '';

  guardar(): void {
    const nombre = this.nombre.trim();
    if (nombre.length >= 2) this.ref.close(nombre);
  }
}
