import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { forkJoin, finalize } from 'rxjs';
import Swal from 'sweetalert2';
import { AprobadorAccionCorrectiva, UsuarioResumen } from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';

@Component({
  selector: 'app-aprobadores-acciones-tab',
  standalone: true,
  imports: [FormsModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './aprobadores-acciones-tab.component.html',
  styleUrl: './aprobadores-acciones-tab.component.scss',
})
export class AprobadoresAccionesTabComponent implements OnInit {
  private readonly api = inject(CalidadApiService);
  readonly aprobadores = signal<AprobadorAccionCorrectiva[]>([]);
  readonly usuarios = signal<UsuarioResumen[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  busqueda = '';
  usuarioSeleccionadoId = '';

  ngOnInit(): void {
    this.cargar();
  }

  usuariosFiltrados(): UsuarioResumen[] {
    const termino = this.busqueda.trim().toLowerCase();
    if (!termino) return this.usuarios();
    return this.usuarios().filter(
      (usuario) =>
        usuario.nombre.toLowerCase().includes(termino) ||
        usuario.correo.toLowerCase().includes(termino) ||
        usuario.rol?.nombre.toLowerCase().includes(termino),
    );
  }

  cargar(): void {
    this.cargando.set(true);
    forkJoin({
      aprobadores: this.api.listarAprobadoresAcciones(),
      usuarios: this.api.usuariosDisponiblesAprobacion(),
    })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (respuesta) => {
          this.aprobadores.set(respuesta.aprobadores.data);
          this.usuarios.set(respuesta.usuarios.data);
          this.usuarioSeleccionadoId = '';
        },
        error: (e: { error?: { message?: string } }) =>
          void Swal.fire({
            title: 'No se pudo cargar la configuración',
            text: e.error?.message ?? 'Inténtalo nuevamente.',
            icon: 'error',
            confirmButtonText: 'Aceptar',
          }),
      });
  }

  agregar(): void {
    if (!this.usuarioSeleccionadoId || this.guardando()) {
      void Swal.fire({
        title: 'Selecciona un usuario',
        text: 'Busca y selecciona un usuario activo antes de agregarlo.',
        icon: 'info',
        confirmButtonText: 'Entendido',
      });
      return;
    }
    this.guardando.set(true);
    this.api
      .agregarAprobadorAcciones(this.usuarioSeleccionadoId)
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: () => {
          void Swal.fire({
            title: 'Usuario autorizado',
            text: 'Ahora puede aprobar y cerrar acciones correctivas.',
            icon: 'success',
            confirmButtonText: 'Aceptar',
          });
          this.cargar();
        },
        error: (e: { error?: { message?: string } }) =>
          void Swal.fire({
            title: 'No se pudo agregar',
            text: e.error?.message ?? 'Inténtalo nuevamente.',
            icon: 'error',
            confirmButtonText: 'Aceptar',
          }),
      });
  }

  retirar(aprobador: AprobadorAccionCorrectiva): void {
    void Swal.fire({
      title: '¿Retirar autorización?',
      text: `${aprobador.usuario?.nombre ?? 'Este usuario'} ya no podrá cerrar acciones correctivas.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, retirar',
      cancelButtonText: 'Cancelar',
    }).then((resultado) => {
      if (!resultado.isConfirmed) return;
      this.api.retirarAprobadorAcciones(aprobador.id).subscribe({
        next: () => {
          void Swal.fire({
            title: 'Autorización retirada',
            icon: 'success',
            confirmButtonText: 'Aceptar',
          });
          this.cargar();
        },
        error: (e: { error?: { message?: string } }) =>
          void Swal.fire({
            title: 'No se pudo retirar',
            text: e.error?.message ?? 'Inténtalo nuevamente.',
            icon: 'error',
            confirmButtonText: 'Aceptar',
          }),
      });
    });
  }
}
