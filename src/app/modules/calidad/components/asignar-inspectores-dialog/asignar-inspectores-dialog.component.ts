import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { forkJoin } from 'rxjs';

import { UsuarioResumen } from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';

@Component({
  selector: 'app-asignar-inspectores-dialog',
  standalone: true,
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Asignar inspectores</h2>
    <mat-dialog-content>
      @if (cargando()) { <p>Cargando usuarios...</p> }
      @else {
        <mat-form-field appearance="outline" style="width: 100%">
          <mat-label>Inspectores responsables</mat-label>
          <mat-select multiple [(ngModel)]="seleccionados">
            @for (usuario of usuarios(); track usuario.id) {
              <mat-option [value]="usuario.id">{{ usuario.nombre }} · {{ usuario.correo }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        @if (error()) { <p role="alert">{{ error() }}</p> }
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [disabled]="guardando()" (click)="ref.close()">Cancelar</button>
      <button mat-flat-button type="button" [disabled]="cargando() || guardando()" (click)="guardar()">
        Guardar
      </button>
    </mat-dialog-actions>
  `,
})
export class AsignarInspectoresDialogComponent {
  readonly ref = inject(MatDialogRef<AsignarInspectoresDialogComponent>);
  private readonly api = inject(CalidadApiService);
  private readonly data = inject<{ inspeccionId?: string; programacionId?: string }>(MAT_DIALOG_DATA);
  readonly usuarios = signal<UsuarioResumen[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  seleccionados: string[] = [];

  constructor() {
    const asignaciones$ = this.data.programacionId
      ? this.api.inspectoresProgramacion(this.data.programacionId)
      : this.api.inspectoresInspeccion(this.data.inspeccionId!);
    forkJoin({
      usuarios: this.api.inspectoresDisponibles(),
      asignaciones: asignaciones$,
    }).subscribe({
      next: ({ usuarios, asignaciones }) => {
        this.usuarios.set(usuarios.data);
        this.seleccionados = asignaciones.data.map((a) => a.usuarioId);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(e.error?.message || 'No fue posible cargar los inspectores.');
        this.cargando.set(false);
      },
    });
  }

  guardar(): void {
    this.guardando.set(true);
    this.error.set('');
    const guardar$ = this.data.programacionId
      ? this.api.asignarInspectoresProgramacion(this.data.programacionId, this.seleccionados)
      : this.api.asignarInspectores(this.data.inspeccionId!, this.seleccionados);
    guardar$.subscribe({
      next: (r) => this.ref.close(r.data),
      error: (e) => {
        this.error.set(e.error?.message || 'No fue posible actualizar los inspectores.');
        this.guardando.set(false);
      },
    });
  }
}
