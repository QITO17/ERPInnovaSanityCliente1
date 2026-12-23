import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, finalize } from 'rxjs';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSelectModule } from '@angular/material/select';
import { FormatoCalidad, ProgramacionFormato, UsuarioResumen } from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';
import { SessionService } from '../../../../core/auth/session.service';
import { fechaHoyColombia } from '../../../../shared/fecha';

interface ProgramacionDialogData {
  formato: FormatoCalidad;
  programacion?: ProgramacionFormato;
}

@Component({
  selector: 'app-programacion-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
    MatSelectModule,
  ],
  template: `
    <h2 mat-dialog-title>Cronograma y usuarios del formato</h2>
    <mat-dialog-content>
      <p class="formato">
        <strong>{{ data.formato.nombre }}</strong>
      </p>
      @if (puedeAsignar) {
        <section class="assigned-users">
          <h3>Usuarios asignados al formato</h3>
          <p>
            Aplica a las nuevas inspecciones de este formato: programadas, manuales y de Producción.
            Las inspecciones ya creadas conservan sus responsables.
          </p>
          @if (cargandoUsuarios()) {
            <p role="status">Cargando usuarios asignados...</p>
          }
          @if (errorCarga()) {
            <p role="alert">{{ errorCarga() }}</p>
          }
          @if (!usuariosCargados() && !cargandoUsuarios()) {
            <button mat-button type="button" (click)="cargarUsuarios()">
              Cargar usuarios del formato
            </button>
          }
          <mat-form-field appearance="outline" class="full">
            <mat-label>Usuarios responsables</mat-label>
            <mat-select [formControl]="usuariosControl" multiple>
              @for (usuario of usuarios(); track usuario.id) {
                <mat-option [value]="usuario.id">{{ usuario.nombre }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <p class="help">
            La asignación conserva los permisos del rol. Sin asignados, la nueva inspección queda a
            cargo de quien la inicia.
          </p>
          <button
            mat-stroked-button
            type="button"
            (click)="guardarAsignacion()"
            [disabled]="cargandoUsuarios() || guardando() || !!errorCarga() || !usuariosCargados()"
          >
            Guardar usuarios sin cambiar cronograma
          </button>
          @if (asignacionGuardada()) {
            <p role="status">Usuarios del formato guardados.</p>
          }
        </section>
      }
      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }
      <form [formGroup]="form" class="grid">
        <mat-form-field appearance="outline">
          <mat-label>Fecha inicio</mat-label>
          <input matInput type="date" formControlName="fechaInicio" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Fecha fin (opcional)</mat-label>
          <input matInput type="date" formControlName="fechaFin" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full">
          <mat-label>Hora sugerida</mat-label>
          <input matInput type="time" formControlName="horaProgramada" />
        </mat-form-field>
        <fieldset class="full">
          <legend>Días de ejecución</legend>
          <div class="dias">
            @for (dia of dias; track dia.valor) {
              <mat-checkbox
                [checked]="seleccionados.has(dia.valor)"
                [disabled]="!puedeProgramar || guardando()"
                (change)="alternar(dia.valor, $event.checked)"
              >
                {{ dia.nombre }}
              </mat-checkbox>
            }
          </div>
          @if (!seleccionados.size) {
            <small>Selecciona al menos un día.</small>
          }
        </fieldset>
        <mat-slide-toggle class="full" formControlName="activo"
          >Programación activa</mat-slide-toggle
        >
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close [disabled]="guardando()">Cerrar</button>
      @if (puedeProgramar) {
        <button
          mat-flat-button
          color="primary"
          (click)="guardar()"
          [disabled]="
            guardando() ||
            cargandoUsuarios() ||
            !!errorCarga() ||
            (puedeAsignar && !usuariosCargados())
          "
        >
          {{ guardando() ? 'Guardando...' : 'Guardar cronograma' }}
        </button>
      }
    </mat-dialog-actions>
  `,
  styles: [
    `
      .formato {
        margin: 0 0 18px;
        color: #555;
      }
      .grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px 16px;
        min-width: 0;
      }
      .full {
        grid-column: 1/-1;
      }
      .assigned-users {
        padding: 16px;
        margin-bottom: 20px;
        border: 1px solid #e0e5ed;
        border-radius: 12px;
        background: #f8fafc;
      }
      .assigned-users h3 {
        margin: 0 0 8px;
      }
      .assigned-users p {
        color: #526174;
        font-size: 13px;
        line-height: 1.5;
      }
      .assigned-users mat-form-field {
        width: 100%;
      }
      .error {
        color: #a12623;
      }
      fieldset {
        border: 1px solid #ddd;
        border-radius: 8px;
        padding: 12px 16px;
      }
      legend {
        color: #555;
        padding: 0 6px;
      }
      .dias {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 8px;
      }
      small {
        display: block;
        color: #2f7075;
        margin-top: 8px;
      }
      @media (max-width: 700px) {
        .grid {
          min-width: 0;
          grid-template-columns: 1fr;
        }
        .full {
          grid-column: auto;
        }
        .dias {
          grid-template-columns: 1fr 1fr;
        }
      }
    `,
  ],
})
export class ProgramacionDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly ref = inject(MatDialogRef<ProgramacionDialogComponent>);
  readonly data = inject<ProgramacionDialogData>(MAT_DIALOG_DATA);
  private readonly api = inject(CalidadApiService);
  private readonly session = inject(SessionService);
  private readonly destroyRef = inject(DestroyRef);
  get puedeAsignar(): boolean {
    return this.session.hasPermission('inspecciones.asignar');
  }
  get puedeProgramar(): boolean {
    return this.session.hasPermission('calidad.editar');
  }
  readonly usuarios = signal<UsuarioResumen[]>([]);
  readonly usuariosControl = this.fb.nonNullable.control<string[]>([]);
  readonly cargandoUsuarios = signal(false);
  readonly usuariosCargados = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly errorCarga = signal('');
  readonly asignacionGuardada = signal(false);
  readonly dias = [
    { valor: 1, nombre: 'Lunes' },
    { valor: 2, nombre: 'Martes' },
    { valor: 3, nombre: 'Miércoles' },
    { valor: 4, nombre: 'Jueves' },
    { valor: 5, nombre: 'Viernes' },
    { valor: 6, nombre: 'Sábado' },
    { valor: 7, nombre: 'Domingo' },
  ];
  readonly seleccionados = new Set(
    this.data.programacion?.dias.map((dia) => dia.diaSemana) ?? [1, 2, 3, 4, 5, 6],
  );
  readonly form = this.fb.group({
    fechaInicio: [this.data.programacion?.fechaInicio ?? fechaHoyColombia(), Validators.required],
    fechaFin: [this.data.programacion?.fechaFin ?? ''],
    horaProgramada: [this.data.programacion?.horaProgramada?.slice(0, 5) ?? ''],
    activo: [this.data.programacion?.activo ?? true],
  });

  constructor() {
    effect(() => {
      if (this.guardando() || !this.puedeProgramar) this.form.disable({ emitEvent: false });
      else this.form.enable({ emitEvent: false });
      if (
        this.cargandoUsuarios() ||
        this.guardando() ||
        !!this.errorCarga() ||
        !this.puedeAsignar ||
        !this.usuariosCargados()
      )
        this.usuariosControl.disable({ emitEvent: false });
      else this.usuariosControl.enable({ emitEvent: false });
    });
    if (!this.puedeProgramar) this.form.disable();
    if (this.puedeAsignar) this.cargarUsuarios();
  }

  cargarUsuarios(): void {
    if (!this.puedeAsignar || this.cargandoUsuarios() || this.guardando()) return;
    this.cargandoUsuarios.set(true);
    this.usuariosCargados.set(false);
    this.errorCarga.set('');
    forkJoin({
      usuarios: this.api.inspectoresDisponibles(),
      asignados: this.api.inspectoresFormato(this.data.formato.id),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoUsuarios.set(false)),
      )
      .subscribe({
        next: ({ usuarios, asignados }) => {
          const lista = [...usuarios.data];
          for (const asignado of asignados.data)
            if (!lista.some((u) => u.id === asignado.usuarioId)) {
              lista.push({
                id: asignado.usuarioId,
                correo: asignado.inspector?.correo ?? '',
                nombre: `${asignado.inspector?.nombre ?? 'Usuario'} (inactivo: retirar de la selección)`,
              });
            }
          this.usuarios.set(lista);
          this.usuariosControl.setValue(asignados.data.map((a) => a.usuarioId));
          this.usuariosCargados.set(true);
        },
        error: (e) =>
          this.errorCarga.set(
            e.error?.message ?? 'No fue posible cargar los usuarios del formato.',
          ),
      });
  }

  guardarAsignacion(): void {
    if (
      !this.puedeAsignar ||
      !this.usuariosCargados() ||
      this.guardando() ||
      this.cargandoUsuarios() ||
      this.errorCarga()
    )
      return;
    this.guardando.set(true);
    this.error.set('');
    this.asignacionGuardada.set(false);
    this.api
      .asignarInspectoresFormato(this.data.formato.id, this.usuariosControl.value)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: () => this.asignacionGuardada.set(true),
        error: (e) => this.error.set(e.error?.message ?? 'No fue posible guardar la asignación.'),
      });
  }

  alternar(dia: number, activo: boolean): void {
    activo ? this.seleccionados.add(dia) : this.seleccionados.delete(dia);
  }

  guardar(): void {
    if (
      !this.puedeProgramar ||
      this.guardando() ||
      this.cargandoUsuarios() ||
      this.errorCarga() ||
      (this.puedeAsignar && !this.usuariosCargados())
    )
      return;
    this.form.markAllAsTouched();
    if (this.form.invalid || !this.seleccionados.size) return;
    const valor = this.form.getRawValue();
    if (valor.fechaFin && valor.fechaFin < valor.fechaInicio!) {
      this.form.controls.fechaFin.setErrors({ rango: true });
      return;
    }
    const body = {
      fechaInicio: valor.fechaInicio!,
      fechaFin: valor.fechaFin || null,
      horaProgramada: valor.horaProgramada || null,
      activo: valor.activo ?? true,
      dias: [...this.seleccionados].sort((a, b) => a - b),
      ...(this.puedeAsignar ? { usuarioIds: this.usuariosControl.value } : {}),
    };
    this.guardando.set(true);
    this.error.set('');
    const request = this.data.programacion
      ? this.api.actualizarProgramacion(this.data.programacion.id, body)
      : this.api.crearProgramacion({ ...body, formatoCalidadId: this.data.formato.id });
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: () => this.ref.close(true),
        error: (e) => this.error.set(e.error?.message ?? 'No fue posible guardar el cronograma.'),
      });
  }
}
