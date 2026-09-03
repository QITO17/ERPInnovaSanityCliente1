import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import Swal from 'sweetalert2';
import { SessionService } from '../../../../core/auth/session.service';
import { ProgramaCalidad } from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';
import { EstadoChipComponent } from '../estado-chip/estado-chip.component';
import { ProgramaDialogComponent, ProgramaDialogResult } from './programa-dialog.component';

@Component({
  selector: 'app-programas-tab',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    EstadoChipComponent,
  ],
  templateUrl: './programas-tab.component.html',
  styleUrl: './programas-tab.component.scss',
})
export class ProgramasTabComponent implements OnInit {
  private readonly api = inject(CalidadApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly session = inject(SessionService);
  readonly programas = signal<ProgramaCalidad[]>([]);
  readonly filtro = signal('');
  readonly cargando = signal(true);
  readonly pagina = signal(0);
  readonly tamano = signal(10);
  readonly filtrados = computed(() => {
    const termino = this.filtro().trim().toLowerCase();
    return this.programas().filter(
      (programa) =>
        !termino ||
        `${programa.nombre} ${programa.descripcion ?? ''}`.toLowerCase().includes(termino),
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
  buscar(valor: string): void {
    this.filtro.set(valor);
    this.pagina.set(0);
  }
  paginar(evento: PageEvent): void {
    this.pagina.set(evento.pageIndex);
    this.tamano.set(evento.pageSize);
  }

  cargar(): void {
    this.cargando.set(true);
    this.api.listar<ProgramaCalidad>('programas').subscribe({
      next: (respuesta) => this.programas.set(respuesta.data),
      error: () =>
        this.snack.open('No fue posible cargar los programas.', 'Cerrar', { duration: 4000 }),
      complete: () => this.cargando.set(false),
    });
  }

  abrir(programa?: ProgramaCalidad): void {
    this.dialog
      .open(ProgramaDialogComponent, {
        width: '680px',
        maxWidth: '95vw',
        disableClose: true,
        data: { programa },
      })
      .afterClosed()
      .subscribe((resultado?: ProgramaDialogResult) => {
        if (!resultado) return;
        this.api
          .guardarPrograma(programa?.id ?? null, resultado.datos, resultado.archivo)
          .subscribe({
            next: (respuesta) => {
              this.snack.open(respuesta.message || 'Programa guardado.', 'Cerrar', {
                duration: 2800,
              });
              this.cargar();
            },
            error: (error) =>
              this.snack.open(
                error.error?.message ?? 'No fue posible guardar el programa.',
                'Cerrar',
                { duration: 4500 },
              ),
          });
      });
  }

  verPdf(programa: ProgramaCalidad): void {
    if (!programa.archivoPdf) return;
    this.api.descargarPrograma(programa.archivoPdf).subscribe({
      next: (archivo) => {
        const url = URL.createObjectURL(archivo);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.target = '_blank';
        enlace.rel = 'noopener';
        enlace.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      },
      error: () => this.snack.open('No fue posible abrir el PDF.', 'Cerrar', { duration: 4000 }),
    });
  }

  async cambiarEstado(programa: ProgramaCalidad): Promise<void> {
    if (programa.estado) {
      const resultado = await Swal.fire({
        title: '¿Inactivar programa?',
        text: 'Los formatos existentes conservarán la relación, pero no aparecerá para nuevas asignaciones.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Inactivar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#c53633',
      });
      if (!resultado.isConfirmed) return;
      this.api
        .desactivar<ProgramaCalidad>('programas', programa.id)
        .subscribe({ next: () => this.cargar() });
    } else {
      this.api
        .actualizar<ProgramaCalidad>('programas', programa.id, { estado: true })
        .subscribe({ next: () => this.cargar() });
    }
  }
}
