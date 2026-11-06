import { finalize } from 'rxjs';
import { Component, Input, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import Swal from 'sweetalert2';
import { SessionService } from '../../../../core/auth/session.service';
import {
  CategoriaElemento,
  MaestroCalidad,
  MaestroConfig,
  TipoCampo,
  UnidadMedida,
} from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';
import { EstadoChipComponent } from '../estado-chip/estado-chip.component';
import { MaestroDialogComponent } from '../maestro-dialog/maestro-dialog.component';
import { ReglasParametroTabComponent } from '../reglas-parametro-tab/reglas-parametro-tab.component';
import { CamposAccionDialogComponent } from '../campos-accion-dialog/campos-accion-dialog.component';

@Component({
  selector: 'app-maestro-tab',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTooltipModule,
    MatFormFieldModule,
    MatSelectModule,
    EstadoChipComponent,
  ],
  templateUrl: './maestro-tab.component.html',
  styleUrl: './maestro-tab.component.scss',
})
export class MaestroTabComponent implements OnInit {
  @Input({ required: true }) config!: MaestroConfig;
  @Input() unidades: UnidadMedida[] = [];
  @Input() tiposCampo: TipoCampo[] = [];
  @Input() categorias: CategoriaElemento[] = [];
  private readonly api = inject(CalidadApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly session = inject(SessionService);
  readonly registros = signal<MaestroCalidad[]>([]);
  readonly cargando = signal(false);
  readonly filtro = signal('');
  readonly filtroCategoria = signal<string | null>(null);
  readonly pagina = signal(0);
  readonly tamano = signal(10);
  readonly ordenCampo = signal<keyof MaestroCalidad>('nombre');
  readonly ascendente = signal(true);
  readonly seleccionado = signal<string | null>(null);
  readonly filtrados = computed(() => {
    const q = this.filtro().trim().toLowerCase();
    return [...this.registros()]
      .filter(
        (r) =>
          (!this.filtroCategoria() || r.categoriaElementoId === this.filtroCategoria()) &&
          (!q || `${r.codigo} ${r.nombre} ${r.descripcion ?? ''}`.toLowerCase().includes(q)),
      )
      .sort(
        (a, b) =>
          String(a[this.ordenCampo()] ?? '').localeCompare(String(b[this.ordenCampo()] ?? '')) *
          (this.ascendente() ? 1 : -1),
      );
  });
  readonly visibles = computed(() =>
    this.filtrados().slice(this.pagina() * this.tamano(), (this.pagina() + 1) * this.tamano()),
  );

  ngOnInit(): void {
    this.cargar();
  }
  puede(accion: string): boolean {
    return this.session.hasPermission(`calidad.${accion}`);
  }
  cargar(): void {
    this.cargando.set(true);
    this.api
      .listar<MaestroCalidad>(this.config.key)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (r) => this.registros.set(r.data),
        error: () =>
          this.snack.open('No fue posible cargar los registros.', 'Cerrar', { duration: 4000 }),
      });
  }
  buscar(value: string): void {
    this.filtro.set(value);
    this.pagina.set(0);
  }
  ordenar(campo: keyof MaestroCalidad): void {
    if (this.ordenCampo() === campo) this.ascendente.update((v) => !v);
    else {
      this.ordenCampo.set(campo);
      this.ascendente.set(true);
    }
  }
  cambiarPagina(e: PageEvent): void {
    this.pagina.set(e.pageIndex);
    this.tamano.set(e.pageSize);
  }
  abrir(registro?: MaestroCalidad): void {
    this.seleccionado.set(registro?.id ?? null);
    this.dialog
      .open(MaestroDialogComponent, {
        width: '720px',
        maxWidth: '95vw',
        disableClose: true,
        data: {
          config: this.config,
          registro,
          unidades: this.unidades,
          tiposCampo: this.tiposCampo,
          categorias: this.categorias,
        },
      })
      .afterClosed()
      .subscribe((body?: Partial<MaestroCalidad>) => {
        if (!body) return;
        const request = registro
          ? this.api.actualizar(this.config.key, registro.id, body)
          : this.api.crear(this.config.key, body);
        request.subscribe({
          next: (r) => {
            this.snack.open(r.message || 'Registro guardado.', 'Cerrar', { duration: 2500 });
            this.cargar();
          },
          error: (e) =>
            this.snack.open(e.error?.message ?? 'No fue posible guardar.', 'Cerrar', {
              duration: 4500,
            }),
        });
      });
  }
  abrirEscenarios(registro: MaestroCalidad): void {
    this.dialog.open(ReglasParametroTabComponent, {
      width: '1200px',
      maxWidth: '98vw',
      disableClose: true,
      data: { parametroId: registro.id },
    });
  }
  abrirCamposAccion(registro: MaestroCalidad): void {
    this.dialog.open(CamposAccionDialogComponent, {
      width: '860px',
      maxWidth: '96vw',
      disableClose: true,
      data: {
        origen: 'parametros',
        origenId: registro.id,
        nombreOrigen: registro.nombre,
      },
    });
  }
  async cambiarEstado(registro: MaestroCalidad): Promise<void> {
    if (registro.estado) {
      const result = await Swal.fire({
        title: '¿Desactivar registro?',
        text: registro.nombre,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Desactivar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#c53633',
      });
      if (!result.isConfirmed) return;
      this.api.desactivar(this.config.key, registro.id).subscribe({
        next: (r) => {
          this.snack.open(r.message, 'Cerrar', { duration: 2500 });
          this.cargar();
        },
      });
    } else {
      this.api.actualizar(this.config.key, registro.id, { estado: true }).subscribe({
        next: (r) => {
          this.snack.open(r.message, 'Cerrar', { duration: 2500 });
          this.cargar();
        },
      });
    }
  }
}
