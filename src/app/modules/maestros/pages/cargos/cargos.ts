import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MaestroEncabezado } from '../../shared/maestro-encabezado';
import { MaestroFiltros, filtroMaestroVacio, coincideMaestro } from '../../shared/maestro-filtros';
import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { SessionService } from '../../../../core/auth/session.service';
import { Cargo, CargosService } from './cargos.service';
import { finalize } from 'rxjs';
import Swal from 'sweetalert2';
@Component({
  standalone: true,
  imports: [
    MatPaginatorModule,
    MaestroEncabezado,
    MaestroFiltros,
    FormsModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatTooltipModule,
    AppHeader,
    AppFooter,
  ],
  templateUrl: './cargos.html',
  styleUrl: './cargos.scss',
})
export class Cargos {
  readonly session = inject(SessionService);
  private service = inject(CargosService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  readonly filas = signal<Cargo[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly filtro = signal(filtroMaestroVacio());
  readonly abierto = signal(false);
  readonly seleccionado = signal<Cargo | null>(null);
  readonly visibles = computed(() =>
    this.filas().filter((cargo) =>
      coincideMaestro(cargo, this.filtro(), [cargo.nombre, cargo.descripcion]),
    ),
  );
  readonly pagina = signal(0);
  readonly tamanoPagina = signal(10);
  readonly paginadas = computed(() =>
    this.visibles().slice(
      this.pagina() * this.tamanoPagina(),
      (this.pagina() + 1) * this.tamanoPagina(),
    ),
  );
  cambiarPagina(evento: PageEvent): void {
    this.pagina.set(evento.pageIndex);
    this.tamanoPagina.set(evento.pageSize);
  }
  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    descripcion: ['', Validators.maxLength(255)],
    estado: [true],
  });
  ngOnInit() {
    this.cargar();
  }
  volverMaestros(): void {
    void this.router.navigate(['/maestros']);
  }
  cargar() {
    this.loading.set(true);
    this.error.set('');
    this.service
      .getAll()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (r) => {
          this.filas.set(r.data);
          this.pagina.set(0);
        },
        error: (e) => this.error.set(e.error?.message ?? 'No fue posible cargar los cargos.'),
      });
  }
  editar(c: Cargo | null) {
    if (!this.session.hasPermission(c ? 'Cargos.Editar' : 'Cargos.Crear')) return;
    this.seleccionado.set(c);
    this.form.reset({
      nombre: c?.nombre ?? '',
      descripcion: c?.descripcion ?? '',
      estado: c?.estado ?? true,
    });
    this.abierto.set(true);
  }
  guardar() {
    this.form.controls.nombre.setValue(this.form.controls.nombre.value.trim());
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;
    const c = this.seleccionado();
    if (!this.session.hasPermission(c ? 'Cargos.Editar' : 'Cargos.Crear')) return;
    this.saving.set(true);
    const req = c
      ? this.service.update(c.id, this.form.getRawValue())
      : this.service.create(this.form.getRawValue());
    req.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.abierto.set(false);
        this.cargar();
      },
      error: (e) => this.error.set(e.error?.message ?? 'No fue posible guardar el cargo.'),
    });
  }
  inactivar(c: Cargo) {
    if (!this.session.hasPermission('Cargos.Editar')) return;
    this.service
      .update(c.id, { nombre: c.nombre, descripcion: c.descripcion, estado: false })
      .subscribe({
        next: () => this.cargar(),
        error: (e) => this.error.set(e.error?.message ?? 'No fue posible inactivar el cargo.'),
      });
  }
  async eliminar(c: Cargo) {
    if (!this.session.hasPermission('Cargos.Eliminar')) return;
    const a = await Swal.fire({
      title: '¿Eliminar cargo?',
      text: c.nombre,
      showCancelButton: true,
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
    });
    if (!a.isConfirmed) return;
    this.service.delete(c.id).subscribe({
      next: () => this.cargar(),
      error: async (e) => {
        this.error.set(e.error?.message ?? 'No fue posible eliminar el cargo.');
        if (e.status === 409 && c.estado && this.session.hasPermission('Cargos.Editar')) {
          const r = await Swal.fire({
            title: 'Cargo asignado',
            text: e.error?.message,
            showCancelButton: true,
            confirmButtonText: 'Inactivar',
            cancelButtonText: 'Cancelar',
          });
          if (r.isConfirmed) this.inactivar(c);
        }
      },
    });
  }
}
