import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CategoriaLugarFormato, LugarInspeccion } from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';

export interface IniciarInspeccionDialogData {
  formatoId: string;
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

  readonly categorias = signal<CategoriaLugarFormato[]>([]);
  readonly lugares = signal<LugarInspeccion[]>([]);
  readonly cargandoCategorias = signal(true);
  categoriaId: string | null = null;
  lugarId: string | null = null;

  ngOnInit(): void {
    this.api.lugaresOperativosFormato(this.data.formatoId).subscribe({
      next: (respuesta) => {
        this.categorias.set(respuesta.data);
        if (respuesta.data.length === 1) {
          const categoria = respuesta.data[0];
          this.cambiarCategoria(categoria.id);
        }
      },
      error: (error: { error?: { message?: string } }) => {
        this.snack.open(
          error.error?.message ?? 'No fue posible cargar los lugares asignados al formato.',
          'Cerrar',
          { duration: 4500 },
        );
        this.cargandoCategorias.set(false);
      },
      complete: () => this.cargandoCategorias.set(false),
    });
  }

  cambiarCategoria(categoriaId: string): void {
    this.categoriaId = categoriaId;
    this.lugarId = null;
    const categoria = this.categorias().find((item) => item.id === categoriaId);
    const lugares = categoria?.lugares ?? [];
    this.lugares.set(lugares);
    if (lugares.length === 1) this.lugarId = lugares[0].id;
  }

  confirmar(): void {
    if (this.lugarId) this.ref.close(this.lugarId);
  }
}
