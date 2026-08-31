import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize, forkJoin } from 'rxjs';
import { AsignacionCampoAccion, CampoAccionCorrectiva } from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';

export interface CamposAccionDialogData {
  origen: 'parametros' | 'criterios-inspeccion';
  origenId: string;
  nombreOrigen: string;
}

interface CampoSeleccionado {
  campo: CampoAccionCorrectiva;
  obligatorio: boolean;
}

@Component({
  selector: 'app-campos-accion-dialog',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './campos-accion-dialog.component.html',
  styleUrl: './campos-accion-dialog.component.scss',
})
export class CamposAccionDialogComponent implements OnInit {
  readonly data = inject<CamposAccionDialogData>(MAT_DIALOG_DATA);
  private readonly api = inject(CalidadApiService);
  private readonly ref = inject(MatDialogRef<CamposAccionDialogComponent>);
  private readonly snack = inject(MatSnackBar);

  readonly catalogo = signal<CampoAccionCorrectiva[]>([]);
  readonly seleccionados = signal<CampoSeleccionado[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly disponibles = computed(() => {
    const seleccionados = new Set(this.seleccionados().map((item) => item.campo.id));
    return this.catalogo()
      .filter((campo) => campo.estado && !seleccionados.has(campo.id))
      .sort((a, b) => a.orden - b.orden);
  });

  ngOnInit(): void {
    forkJoin({
      catalogo: this.api.listar<CampoAccionCorrectiva>('campos-accion-correctiva'),
      asignados: this.api.listarCamposAccionAsignados(this.data.origen, this.data.origenId),
    })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ catalogo, asignados }) => {
          this.catalogo.set(catalogo.data);
          this.seleccionados.set(
            [...asignados.data]
              .sort((a, b) => a.orden - b.orden)
              .filter((asignacion) => !!asignacion.campo)
              .map((asignacion) => ({
                campo: asignacion.campo!,
                obligatorio: asignacion.obligatorioOverride ?? asignacion.campo!.obligatorio,
              })),
          );
        },
        error: (error: { error?: { message?: string } }) => {
          this.snack.open(
            error.error?.message ?? 'No fue posible cargar los campos configurables.',
            'Cerrar',
            { duration: 4500 },
          );
        },
      });
  }

  agregar(campo: CampoAccionCorrectiva): void {
    this.seleccionados.update((actuales) => [
      ...actuales,
      { campo, obligatorio: campo.obligatorio },
    ]);
  }

  quitar(id: string): void {
    this.seleccionados.update((actuales) => actuales.filter((item) => item.campo.id !== id));
  }

  cambiarObligatorio(id: string, obligatorio: boolean): void {
    this.seleccionados.update((actuales) =>
      actuales.map((item) => (item.campo.id === id ? { ...item, obligatorio } : item)),
    );
  }

  mover(indice: number, desplazamiento: number): void {
    const destino = indice + desplazamiento;
    if (destino < 0 || destino >= this.seleccionados().length) return;
    this.seleccionados.update((actuales) => {
      const copia = [...actuales];
      [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
      return copia;
    });
  }

  guardar(): void {
    this.guardando.set(true);
    const campos: Array<
      Pick<AsignacionCampoAccion, 'campoAccionCorrectivaId' | 'orden' | 'obligatorioOverride'>
    > = this.seleccionados().map((item, indice) => ({
      campoAccionCorrectivaId: item.campo.id,
      orden: indice + 1,
      obligatorioOverride: item.obligatorio,
    }));

    this.api
      .guardarCamposAccionAsignados(this.data.origen, this.data.origenId, campos)
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: (respuesta) => {
          this.snack.open(respuesta.message, 'Cerrar', { duration: 2500 });
          this.ref.close(true);
        },
        error: (error: { error?: { message?: string } }) => {
          this.snack.open(
            error.error?.message ?? 'No fue posible guardar la configuración.',
            'Cerrar',
            { duration: 4500 },
          );
        },
      });
  }
}
