import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SessionService } from '../../../../core/auth/session.service';
import {
  CriterioInspeccion,
  NivelSeveridad,
  TipoAccion,
  TipoCampo,
} from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';
import { EstadoChipComponent } from '../estado-chip/estado-chip.component';
import { CamposAccionDialogComponent } from '../campos-accion-dialog/campos-accion-dialog.component';
import { CriterioDialogComponent } from './criterio-dialog.component';

@Component({
  selector: 'app-criterios-tab',
  standalone: true,
  imports: [FormsModule, MatButtonModule, MatIconModule, EstadoChipComponent],
  templateUrl: './criterios-tab.component.html',
  styleUrl: './criterios-tab.component.scss',
})
export class CriteriosTabComponent implements OnInit {
  private readonly api = inject(CalidadApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly session = inject(SessionService);
  readonly criterios = signal<CriterioInspeccion[]>([]);
  readonly tipos = signal<TipoCampo[]>([]);
  readonly severidades = signal<NivelSeveridad[]>([]);
  readonly acciones = signal<TipoAccion[]>([]);
  readonly filtro = signal('');
  readonly visibles = computed(() => {
    const q = this.filtro().trim().toLowerCase();
    return this.criterios().filter(
      (c) => !q || `${c.nombre} ${c.pregunta}`.toLowerCase().includes(q),
    );
  });
  ngOnInit(): void {
    this.api
      .listar<TipoCampo>('tipos-campo')
      .subscribe((r) => this.tipos.set(r.data.filter((x) => x.estado)));
    this.api
      .listar<NivelSeveridad>('niveles-severidad')
      .subscribe((r) => this.severidades.set(r.data.filter((x) => x.estado)));
    this.api
      .listar<TipoAccion>('tipos-accion')
      .subscribe((r) => this.acciones.set(r.data.filter((x) => x.estado)));
    this.cargar();
  }
  puede(accion: string): boolean {
    return this.session.hasPermission(`calidad.${accion}`);
  }
  cargar(): void {
    this.api
      .listar<CriterioInspeccion>('criterios-inspeccion')
      .subscribe((r) => this.criterios.set(r.data));
  }
  abrir(criterio?: CriterioInspeccion): void {
    this.dialog
      .open(CriterioDialogComponent, {
        width: '820px',
        maxWidth: '96vw',
        disableClose: true,
        data: {
          criterio,
          tiposCampo: this.tipos(),
          severidades: this.severidades(),
          tiposAccion: this.acciones(),
        },
      })
      .afterClosed()
      .subscribe((body?: Partial<CriterioInspeccion>) => {
        if (!body) return;
        const req = criterio
          ? this.api.actualizar('criterios-inspeccion', criterio.id, body)
          : this.api.crear('criterios-inspeccion', body);
        req.subscribe({
          next: (r) => {
            this.snack.open(r.message || 'Criterio guardado.', 'Cerrar', { duration: 2500 });
            this.cargar();
          },
          error: (e) =>
            this.snack.open(e.error?.message || 'No fue posible guardar el criterio.', 'Cerrar', {
              duration: 4500,
            }),
        });
      });
  }
  abrirCamposAccion(criterio: CriterioInspeccion): void {
    this.dialog.open(CamposAccionDialogComponent, {
      width: '860px',
      maxWidth: '96vw',
      disableClose: true,
      data: {
        origen: 'criterios-inspeccion',
        origenId: criterio.id,
        nombreOrigen: criterio.nombre,
      },
    });
  }
}
