import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import Swal from 'sweetalert2';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { SessionService } from '../../../../core/auth/session.service';
import { EstadoChipComponent } from '../../components/estado-chip/estado-chip.component';
import { FormatoDialogComponent } from '../../components/formato-dialog/formato-dialog.component';
import { FormatoLugaresDialogComponent } from '../../components/formato-lugares-dialog/formato-lugares-dialog.component';
import { ProgramacionDialogComponent } from '../../components/programacion-dialog/programacion-dialog.component';
import {
  FormatoCalidad,
  ProgramaCalidad,
  ProgramacionFormato,
  TipoInspeccion,
} from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';
@Component({
  selector: 'app-formatos-calidad',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    AppHeader,
    AppFooter,
    EstadoChipComponent,
  ],
  templateUrl: './formatos-calidad.component.html',
  styleUrl: './formatos-calidad.component.scss',
})
export class FormatosCalidadComponent implements OnInit {
  private readonly api = inject(CalidadApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  private readonly router = inject(Router);
  readonly session = inject(SessionService);
  readonly formatos = signal<FormatoCalidad[]>([]);
  readonly tipos = signal<TipoInspeccion[]>([]);
  readonly programas = signal<ProgramaCalidad[]>([]);
  readonly filtro = signal('');
  readonly loading = signal(true);
  readonly pagina = signal(0);
  readonly tamano = signal(10);
  readonly filtrados = computed(() => {
    const q = this.filtro().toLowerCase();
    return this.formatos().filter(
      (f) =>
        !q ||
        `${f.codigo} ${f.nombre} ${f.tipoInspeccion?.nombre ?? ''} ${f.programa?.nombre ?? ''}`
          .toLowerCase()
          .includes(q),
    );
  });
  readonly visibles = computed(() =>
    this.filtrados().slice(this.pagina() * this.tamano(), (this.pagina() + 1) * this.tamano()),
  );
  ngOnInit(): void {
    this.api.listar<TipoInspeccion>('tipos-inspeccion').subscribe((r) => this.tipos.set(r.data));
    this.api.listar<ProgramaCalidad>('programas').subscribe((r) => this.programas.set(r.data));
    this.cargar();
  }
  puede(a: string): boolean {
    return this.session.hasPermission(`calidad.${a}`);
  }
  cargar(): void {
    this.loading.set(true);
    this.api.listar<FormatoCalidad>('formatos').subscribe({
      next: (r) => this.formatos.set(r.data),
      error: () => this.snack.open('No fue posible cargar formatos.', 'Cerrar', { duration: 4000 }),
      complete: () => this.loading.set(false),
    });
  }
  buscar(v: string): void {
    this.filtro.set(v);
    this.pagina.set(0);
  }
  paginar(e: PageEvent): void {
    this.pagina.set(e.pageIndex);
    this.tamano.set(e.pageSize);
  }
  detalle(f: FormatoCalidad): void {
    this.router.navigate(['/calidad/formatos', f.id]);
  }
  abrir(f?: FormatoCalidad): void {
    this.dialog
      .open(FormatoDialogComponent, {
        width: '720px',
        maxWidth: '95vw',
        disableClose: true,
        data: { formato: f, tipos: this.tipos(), programas: this.programas() },
      })
      .afterClosed()
      .subscribe((b?: Partial<FormatoCalidad>) => {
        if (!b) return;
        const req = f
          ? this.api.actualizar<FormatoCalidad>('formatos', f.id, b)
          : this.api.crear<FormatoCalidad>('formatos', b);
        req.subscribe({
          next: (r) => {
            this.snack.open(r.message || 'Formato guardado.', 'Cerrar', { duration: 2500 });
            this.cargar();
          },
          error: (e) =>
            this.snack.open(e.error?.message ?? 'No fue posible guardar.', 'Cerrar', {
              duration: 4500,
            }),
        });
      });
  }
  programar(f: FormatoCalidad): void {
    this.api.listarProgramaciones(f.id).subscribe({
      next: (r) => {
        const actual = r.data[0];
        this.dialog
          .open(ProgramacionDialogComponent, {
            width: '720px',
            maxWidth: '96vw',
            disableClose: true,
            data: { formato: f, programacion: actual },
          })
          .afterClosed()
          .subscribe((body?: Partial<ProgramacionFormato> & { dias: number[] }) => {
            if (!body) return;
            const req = actual
              ? this.api.actualizarProgramacion(actual.id, body)
              : this.api.crearProgramacion({ ...body, formatoCalidadId: f.id });
            req.subscribe({
              next: (respuesta) =>
                this.snack.open(respuesta.message || 'Programación guardada.', 'Cerrar', {
                  duration: 3000,
                }),
              error: (e) =>
                this.snack.open(
                  e.error?.message ?? 'No fue posible guardar la programación.',
                  'Cerrar',
                  { duration: 4500 },
                ),
            });
          });
      },
      error: () =>
        this.snack.open('No fue posible consultar la programación.', 'Cerrar', { duration: 4000 }),
    });
  }

  asignarLugares(f: FormatoCalidad): void {
    this.dialog.open(FormatoLugaresDialogComponent, {
      width: '900px',
      maxWidth: '96vw',
      maxHeight: '92vh',
      disableClose: true,
      data: { formato: f },
    });
  }

  async estado(f: FormatoCalidad): Promise<void> {
    if (f.estado) {
      const x = await Swal.fire({
        title: '¿Desactivar formato?',
        text: f.nombre,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Desactivar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#c53633',
      });
      if (!x.isConfirmed) return;
      this.api.desactivar<FormatoCalidad>('formatos', f.id).subscribe(() => this.cargar());
    } else
      this.api
        .actualizar<FormatoCalidad>('formatos', f.id, { estado: true })
        .subscribe(() => this.cargar());
  }
}
