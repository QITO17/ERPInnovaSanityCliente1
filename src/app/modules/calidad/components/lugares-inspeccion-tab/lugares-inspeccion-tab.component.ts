import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';
import { SessionService } from '../../../../core/auth/session.service';
import { CategoriaLugarInspeccion, LugarInspeccion } from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';
import { NombreLugarDialogComponent, NombreLugarDialogData } from './nombre-lugar-dialog.component';

@Component({
  selector: 'app-lugares-inspeccion-tab',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatTooltipModule],
  templateUrl: './lugares-inspeccion-tab.component.html',
  styleUrl: './lugares-inspeccion-tab.component.scss',
})
export class LugaresInspeccionTabComponent implements OnInit {
  private readonly api = inject(CalidadApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly session = inject(SessionService);

  readonly categorias = signal<CategoriaLugarInspeccion[]>([]);
  readonly lugares = signal<LugarInspeccion[]>([]);
  readonly categoriaSeleccionadaId = signal<string | null>(null);
  readonly cargando = signal(true);
  readonly categoriaSeleccionada = computed(() =>
    this.categorias().find((categoria) => categoria.id === this.categoriaSeleccionadaId()),
  );
  readonly lugaresSeleccionados = computed(() =>
    this.lugares()
      .filter((lugar) => lugar.categoriaLugarInspeccionId === this.categoriaSeleccionadaId())
      .sort((a, b) => a.orden - b.orden),
  );

  ngOnInit(): void {
    this.cargar();
  }

  puede(accion: string): boolean {
    return this.session.hasPermission(`calidad.${accion}`);
  }

  cargar(): void {
    this.cargando.set(true);
    forkJoin({
      categorias: this.api.listarCategoriasLugar(),
      lugares: this.api.listarLugaresInspeccion(),
    }).subscribe({
      next: ({ categorias, lugares }) => {
        this.categorias.set(categorias.data.sort((a, b) => a.orden - b.orden));
        this.lugares.set(lugares.data);
        const actualExiste = categorias.data.some(
          (categoria) => categoria.id === this.categoriaSeleccionadaId(),
        );
        if (!actualExiste) this.categoriaSeleccionadaId.set(categorias.data[0]?.id ?? null);
      },
      error: (error: { error?: { message?: string } }) => {
        this.snack.open(
          error.error?.message ?? 'No fue posible cargar los lugares de inspección.',
          'Cerrar',
          { duration: 4500 },
        );
        this.cargando.set(false);
      },
      complete: () => this.cargando.set(false),
    });
  }

  seleccionarCategoria(id: string): void {
    this.categoriaSeleccionadaId.set(id);
  }

  abrirCategoria(categoria?: CategoriaLugarInspeccion): void {
    if (!this.puede(categoria ? 'editar' : 'crear')) return;
    const data: NombreLugarDialogData = {
      titulo: categoria ? 'Editar punto de muestreo' : 'Nuevo punto de muestreo',
      etiqueta: 'Nombre del punto de muestreo',
      nombre: categoria?.nombre,
    };
    this.dialog
      .open(NombreLugarDialogComponent, { width: '480px', maxWidth: '95vw', data })
      .afterClosed()
      .subscribe((nombre?: string) => {
        if (!nombre) return;
        const solicitud = categoria
          ? this.api.actualizarCategoriaLugar(categoria.id, { nombre })
          : this.api.crearCategoriaLugar(nombre);
        solicitud.subscribe({
          next: (respuesta) => {
            this.snack.open(respuesta.message, 'Cerrar', { duration: 2500 });
            this.cargar();
          },
          error: (error: { error?: { message?: string } }) =>
            this.snack.open(error.error?.message ?? 'No fue posible guardar.', 'Cerrar', {
              duration: 4500,
            }),
        });
      });
  }

  abrirLugar(lugar?: LugarInspeccion): void {
    if (!this.puede(lugar ? 'editar' : 'crear')) return;
    const categoria = this.categoriaSeleccionada();
    if (!categoria || (!lugar && !categoria.estado)) return;
    const data: NombreLugarDialogData = {
      titulo: lugar ? 'Editar lugar' : `Nuevo lugar en ${categoria.nombre}`,
      etiqueta: 'Nombre del lugar',
      nombre: lugar?.nombre,
    };
    this.dialog
      .open(NombreLugarDialogComponent, { width: '520px', maxWidth: '95vw', data })
      .afterClosed()
      .subscribe((nombre?: string) => {
        if (!nombre) return;
        const solicitud = lugar
          ? this.api.actualizarLugarInspeccion(lugar.id, { nombre })
          : this.api.crearLugarInspeccion(nombre, categoria.id);
        solicitud.subscribe({
          next: (respuesta) => {
            this.snack.open(respuesta.message, 'Cerrar', { duration: 2500 });
            this.cargar();
          },
          error: (error: { error?: { message?: string } }) =>
            this.snack.open(error.error?.message ?? 'No fue posible guardar.', 'Cerrar', {
              duration: 4500,
            }),
        });
      });
  }

  async cambiarEstadoCategoria(categoria: CategoriaLugarInspeccion): Promise<void> {
    if (!this.puede('editar')) return;
    if (categoria.estado) {
      const confirmacion = await Swal.fire({
        title: '¿Inactivar punto de muestreo?',
        text: 'Sus lugares dejarán de estar disponibles para iniciar inspecciones.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Inactivar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#2f7075',
      });
      if (!confirmacion.isConfirmed) return;
    }
    this.api.actualizarCategoriaLugar(categoria.id, { estado: !categoria.estado }).subscribe({
      next: () => this.cargar(),
      error: (error: { error?: { message?: string } }) =>
        this.snack.open(error.error?.message ?? 'No fue posible cambiar el estado.', 'Cerrar', {
          duration: 4500,
        }),
    });
  }

  async cambiarEstadoLugar(lugar: LugarInspeccion): Promise<void> {
    if (!this.puede('editar')) return;
    if (!lugar.estado && !this.categoriaSeleccionada()?.estado) return;
    if (lugar.estado) {
      const confirmacion = await Swal.fire({
        title: '¿Inactivar lugar?',
        text: 'No aparecerá al iniciar nuevas inspecciones.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Inactivar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#2f7075',
      });
      if (!confirmacion.isConfirmed) return;
    }
    this.api.actualizarLugarInspeccion(lugar.id, { estado: !lugar.estado }).subscribe({
      next: () => this.cargar(),
      error: (error: { error?: { message?: string } }) =>
        this.snack.open(error.error?.message ?? 'No fue posible cambiar el estado.', 'Cerrar', {
          duration: 4500,
        }),
    });
  }
}
