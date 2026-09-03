import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CategoriaLugarInspeccion, LugarInspeccion } from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';

export interface IniciarInspeccionDialogData {
  formatoNombre: string;
}

@Component({
  selector: 'app-iniciar-inspeccion-dialog',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './iniciar-inspeccion-dialog.component.html',
  styleUrl: './iniciar-inspeccion-dialog.component.scss',
})
export class IniciarInspeccionDialogComponent implements OnInit {
  readonly data = inject<IniciarInspeccionDialogData>(MAT_DIALOG_DATA);
  readonly ref = inject(MatDialogRef<IniciarInspeccionDialogComponent>);
  private readonly api = inject(CalidadApiService);
  private readonly snack = inject(MatSnackBar);

  readonly categorias = signal<CategoriaLugarInspeccion[]>([]);
  readonly lugares = signal<LugarInspeccion[]>([]);
  readonly cargandoCategorias = signal(true);
  readonly cargandoLugares = signal(false);
  categoriaId: string | null = null;
  lugarId: string | null = null;

  ngOnInit(): void {
    this.api.listarCategoriasLugar(true).subscribe({
      next: (respuesta) => this.categorias.set(respuesta.data),
      error: (error: { error?: { message?: string } }) => {
        this.snack.open(error.error?.message ?? 'No fue posible cargar las categorías.', 'Cerrar', {
          duration: 4500,
        });
        this.cargandoCategorias.set(false);
      },
      complete: () => this.cargandoCategorias.set(false),
    });
  }

  cambiarCategoria(categoriaId: string): void {
    this.categoriaId = categoriaId;
    this.lugarId = null;
    this.lugares.set([]);
    this.cargandoLugares.set(true);
    this.api.listarLugaresInspeccion(categoriaId, true).subscribe({
      next: (respuesta) => this.lugares.set(respuesta.data),
      error: (error: { error?: { message?: string } }) => {
        this.snack.open(error.error?.message ?? 'No fue posible cargar los lugares.', 'Cerrar', {
          duration: 4500,
        });
        this.cargandoLugares.set(false);
      },
      complete: () => this.cargandoLugares.set(false),
    });
  }

  confirmar(): void {
    if (this.lugarId) this.ref.close(this.lugarId);
  }
}
