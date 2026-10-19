import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import Swal from 'sweetalert2';
import {
  CategoriaLugarFormato,
  FormatoCalidad,
  LugarFormatoAsignable,
} from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';

export interface FormatoLugaresDialogData {
  formato: FormatoCalidad;
}

@Component({
  selector: 'app-formato-lugares-dialog',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './formato-lugares-dialog.component.html',
  styleUrl: './formato-lugares-dialog.component.scss',
})
export class FormatoLugaresDialogComponent implements OnInit {
  readonly data = inject<FormatoLugaresDialogData>(MAT_DIALOG_DATA);
  readonly ref = inject(MatDialogRef<FormatoLugaresDialogComponent>);
  private readonly api = inject(CalidadApiService);
  private readonly snack = inject(MatSnackBar);

  readonly categorias = signal<CategoriaLugarFormato[]>([]);
  readonly seleccionados = signal<Set<string>>(new Set());
  readonly filtro = signal('');
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly categoriasVisibles = computed(() => {
    const consulta = this.filtro().trim().toLowerCase();
    if (!consulta) return this.categorias();
    return this.categorias()
      .map((categoria) => {
        const coincideCategoria = categoria.nombre.toLowerCase().includes(consulta);
        return {
          ...categoria,
          lugares: coincideCategoria
            ? categoria.lugares
            : categoria.lugares.filter((lugar) =>
                lugar.nombre.toLowerCase().includes(consulta),
              ),
        };
      })
      .filter((categoria) => categoria.lugares.length > 0);
  });

  ngOnInit(): void {
    this.api.obtenerLugaresFormato(this.data.formato.id).subscribe({
      next: (respuesta) => {
        this.categorias.set(respuesta.data.categorias);
        this.seleccionados.set(
          new Set(
            respuesta.data.categorias.flatMap((categoria) =>
              categoria.estado
                ? categoria.lugares
                    .filter((lugar) => lugar.estado && lugar.asignado)
                    .map((lugar) => lugar.id)
                : [],
            ),
          ),
        );
      },
      error: (error) => {
        this.snack.open(
          error.error?.message ?? 'No fue posible cargar los lugares del formato.',
          'Cerrar',
          { duration: 4500 },
        );
      },
      complete: () => this.cargando.set(false),
    });
  }

  alternarLugar(lugar: LugarFormatoAsignable, activo: boolean): void {
    if (!lugar.estado) return;
    const seleccion = new Set(this.seleccionados());
    activo ? seleccion.add(lugar.id) : seleccion.delete(lugar.id);
    this.seleccionados.set(seleccion);
  }

  alternarCategoria(categoria: CategoriaLugarFormato, activo: boolean): void {
    if (!categoria.estado) return;
    const seleccion = new Set(this.seleccionados());
    for (const lugar of categoria.lugares.filter((item) => item.estado)) {
      activo ? seleccion.add(lugar.id) : seleccion.delete(lugar.id);
    }
    this.seleccionados.set(seleccion);
  }

  categoriaCompleta(categoria: CategoriaLugarFormato): boolean {
    const activos = categoria.lugares.filter((lugar) => lugar.estado);
    return activos.length > 0 && activos.every((lugar) => this.seleccionados().has(lugar.id));
  }

  categoriaParcial(categoria: CategoriaLugarFormato): boolean {
    const activos = categoria.lugares.filter((lugar) => lugar.estado);
    const cantidad = activos.filter((lugar) => this.seleccionados().has(lugar.id)).length;
    return cantidad > 0 && cantidad < activos.length;
  }

  async guardar(): Promise<void> {
    const lugarIds = [...this.seleccionados()];
    if (!lugarIds.length) {
      const confirmacion = await Swal.fire({
        title: '¿Guardar sin lugares?',
        text: 'Este formato no podrá iniciar inspecciones hasta que tenga al menos un lugar asignado.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Guardar sin lugares',
        cancelButtonText: 'Volver',
        confirmButtonColor: '#c53633',
        cancelButtonColor: '#6c757d',
        reverseButtons: true,
      });
      if (!confirmacion.isConfirmed) return;
    }

    this.guardando.set(true);
    this.api.guardarLugaresFormato(this.data.formato.id, lugarIds).subscribe({
      next: (respuesta) => {
        this.snack.open(respuesta.message || 'Lugares asignados correctamente.', 'Cerrar', {
          duration: 3000,
        });
        this.ref.close(true);
      },
      error: (error) => {
        this.snack.open(error.error?.message ?? 'No fue posible guardar los lugares.', 'Cerrar', {
          duration: 4500,
        });
        this.guardando.set(false);
      },
    });
  }
}
