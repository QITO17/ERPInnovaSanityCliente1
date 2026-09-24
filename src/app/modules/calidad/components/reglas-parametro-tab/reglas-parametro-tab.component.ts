import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { forkJoin, of, switchMap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { SessionService } from '../../../../core/auth/session.service';
import {
  AccionRegla,
  CondicionRegla,
  NivelSeveridad,
  OperadorCondicion,
  ParametroCalidad,
  ReglaCalidad,
  TipoAccion,
} from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';
import { EstadoChipComponent } from '../estado-chip/estado-chip.component';

export interface ReglasParametroDialogData {
  parametroId: string;
}

@Component({
  selector: 'app-reglas-parametro-tab',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
    EstadoChipComponent,
  ],
  templateUrl: './reglas-parametro-tab.component.html',
  styleUrl: './reglas-parametro-tab.component.scss',
})
export class ReglasParametroTabComponent implements OnInit {
  private readonly api = inject(CalidadApiService);
  private readonly fb = inject(FormBuilder);
  private readonly snack = inject(MatSnackBar);
  readonly dialogData = inject<ReglasParametroDialogData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });
  readonly session = inject(SessionService);
  readonly parametros = signal<ParametroCalidad[]>([]);
  readonly severidades = signal<NivelSeveridad[]>([]);
  readonly tiposAccion = signal<TipoAccion[]>([]);
  readonly parametroId = signal<string | null>(null);
  readonly reglaActual = signal<ReglaCalidad | null>(null);
  readonly guardando = signal(false);
  readonly errorFormulario = signal<string | null>(null);
  readonly parametro = computed(() => this.parametros().find((p) => p.id === this.parametroId()));
  readonly reglas = computed(() =>
    (this.parametro()?.reglas ?? []).sort((a, b) => a.codigo.localeCompare(b.codigo)),
  );
  readonly esSiNo = computed(() => this.parametro()?.tipoCampo?.codigo === 'SI_NO');
  readonly operadoresNumericos: { value: OperadorCondicion; label: string }[] = [
    { value: 'MENOR_QUE', label: 'Menor que' },
    { value: 'MENOR_IGUAL', label: 'Menor o igual que' },
    { value: 'ENTRE', label: 'Entre (incluye límites)' },
    { value: 'FUERA_DE_RANGO', label: 'Fuera del rango' },
    { value: 'MAYOR_QUE', label: 'Mayor que' },
    { value: 'MAYOR_IGUAL', label: 'Mayor o igual que' },
    { value: 'IGUAL', label: 'Igual a' },
  ];
  readonly form = this.fb.group({
    codigo: ['', [Validators.required, Validators.pattern(/^[A-Z0-9_-]{2,30}$/)]],
    nombre: ['', Validators.required],
    resultado: ['NO_CUMPLE' as 'CUMPLE' | 'NO_CUMPLE', Validators.required],
    operador: ['MENOR_QUE' as OperadorCondicion, Validators.required],
    valor1: ['', Validators.required],
    valor2: [''],
    nivelSeveridadId: [null as string | null],
    mensajeIncumplimiento: [''],
    acciones: [[] as string[]],
    estado: [true],
  });

  ngOnInit(): void {
    this.cargar();
  }
  puedeEditar(): boolean {
    return this.session.hasPermission('reglas.editar');
  }
  cargar(seleccionarId?: string): void {
    forkJoin({
      parametros: this.api.listar<ParametroCalidad>('parametros'),
      severidades: this.api.listar<NivelSeveridad>('niveles-severidad'),
      acciones: this.api.listar<TipoAccion>('tipos-accion'),
    }).subscribe(({ parametros, severidades, acciones }) => {
      this.parametros.set(parametros.data.filter((p) => p.estado));
      this.severidades.set(severidades.data.filter((s) => s.estado));
      this.tiposAccion.set(acciones.data.filter((a) => a.estado));
      const id =
        this.dialogData?.parametroId ?? this.parametroId() ?? this.parametros()[0]?.id ?? null;
      this.parametroId.set(id);
      const regla = this.reglas().find((r) => r.id === seleccionarId);
      if (regla) this.editar(regla);
      else if (!this.reglaActual()) this.nueva();
    });
  }
  seleccionarParametro(id: string): void {
    this.parametroId.set(id);
    this.nueva();
  }
  seleccionarOperador(operador: OperadorCondicion): void {
    if (operador !== 'FUERA_DE_RANGO') return;
    const parametro = this.parametro();
    if (!parametro) return;
    this.form.patchValue({
      valor1: String(parametro.valorMinimo ?? ''),
      valor2: String(parametro.valorMaximo ?? ''),
    });
  }

  enDetalleParametro(): boolean {
    return !!this.dialogData?.parametroId;
  }
  nueva(): void {
    this.errorFormulario.set(null);
    this.reglaActual.set(null);
    const p = this.parametro();
    this.form.reset({
      codigo: '',
      nombre: '',
      resultado: 'NO_CUMPLE',
      operador: this.esSiNo() ? 'IGUAL' : 'MENOR_QUE',
      valor1: this.esSiNo() ? 'false' : String(p?.valorMinimo ?? ''),
      valor2: '',
      nivelSeveridadId: null,
      mensajeIncumplimiento: '',
      acciones: [],
      estado: true,
    });
  }
  editar(regla: ReglaCalidad): void {
    this.errorFormulario.set(null);
    this.reglaActual.set(regla);
    const condicion = regla.condiciones?.find((c) => c.estado) ?? regla.condiciones?.[0];
    this.form.reset({
      codigo: regla.codigo,
      nombre: regla.nombre,
      resultado: regla.resultado ?? 'NO_CUMPLE',
      operador: condicion?.operador ?? 'IGUAL',
      valor1: condicion?.valor1 ?? '',
      valor2: condicion?.valor2 ?? '',
      nivelSeveridadId: regla.nivelSeveridadId ?? null,
      mensajeIncumplimiento: regla.mensajeIncumplimiento ?? '',
      acciones: (regla.acciones ?? []).filter((a) => a.estado).map((a) => a.tipoAccionId),
      estado: regla.estado,
    });
  }
  usaDosValores(): boolean {
    return ['ENTRE', 'FUERA_DE_RANGO'].includes(this.form.controls.operador.value ?? '');
  }
  guardar(): void {
    const parametro = this.parametro();
    this.errorFormulario.set(null);
    this.form.markAllAsTouched();
    if (!parametro || this.form.invalid || !this.puedeEditar()) {
      this.errorFormulario.set('Revisa los campos obligatorios antes de guardar el escenario.');
      return;
    }
    if (this.usaDosValores() && !this.form.controls.valor2.value) {
      this.form.controls.valor2.setErrors({ required: true });
      this.errorFormulario.set('Completa los dos valores requeridos por la condición.');
      return;
    }
    const actual = this.reglaActual();
    const raw = this.form.getRawValue();
    this.guardando.set(true);
    const reglaBody: Partial<ReglaCalidad> = {
      parametroCalidadId: parametro.id,
      campoFormatoId: null,
      codigo: raw.codigo!.trim().toUpperCase(),
      nombre: raw.nombre!.trim(),
      resultado: raw.resultado!,
      nivelSeveridadId: raw.resultado === 'CUMPLE' ? null : raw.nivelSeveridadId,
      mensajeIncumplimiento: raw.mensajeIncumplimiento?.trim() || null,
      operadorLogico: 'AND',
      // La regla se mantiene inactiva mientras se guarda su condición. El estado
      // elegido por el usuario se aplica únicamente al terminar toda la operación.
      estado: false,
    };
    const reglaRequest = actual
      ? this.api.actualizarRegla<ReglaCalidad>('reglas-calidad', actual.id, reglaBody)
      : this.api.crearRegla<ReglaCalidad>('reglas-calidad', reglaBody);
    reglaRequest
      .pipe(
        switchMap((respuesta) => {
          const regla = respuesta.data;
          const condicionActual = actual?.condiciones?.[0];
          const condicionBody: Partial<CondicionRegla> = {
            reglaCalidadId: regla.id,
            tipoCondicion: this.esSiNo() ? 'VALOR_EXACTO' : 'RANGO',
            operador: raw.operador!,
            valor1: String(raw.valor1),
            valor2: this.usaDosValores() ? String(raw.valor2) : null,
            orden: 1,
            estado: true,
          };
          const condicionRequest = condicionActual
            ? this.api.actualizarRegla<CondicionRegla>(
                'condiciones-regla',
                condicionActual.id,
                condicionBody,
              )
            : this.api.crearRegla<CondicionRegla>('condiciones-regla', condicionBody);
          const elegidas = new Set(raw.acciones ?? []);
          const existentes = actual?.acciones ?? [];
          const accionesRequest = existentes.map((a) =>
            elegidas.has(a.tipoAccionId)
              ? this.api.actualizarRegla<AccionRegla>('acciones-regla', a.id, { estado: true })
              : this.api.desactivarRegla<AccionRegla>('acciones-regla', a.id),
          );
          for (const tipoAccionId of elegidas)
            if (!existentes.some((a) => a.tipoAccionId === tipoAccionId)) {
              accionesRequest.push(
                this.api.crearRegla<AccionRegla>('acciones-regla', {
                  reglaCalidadId: regla.id,
                  tipoAccionId,
                  orden: accionesRequest.length + 1,
                  estado: true,
                }),
              );
            }
          return forkJoin([
            condicionRequest,
            ...(accionesRequest.length ? accionesRequest : [of(null)]),
          ]).pipe(
            switchMap(() =>
              this.api.actualizarRegla<ReglaCalidad>('reglas-calidad', regla.id, {
                estado: raw.estado!,
              }),
            ),
          );
        }),
      )
      .subscribe({
        next: () => {
          this.snack.open('Escenario guardado.', 'Cerrar', { duration: 2500 });
          const id = actual?.id;
          this.reglaActual.set(null);
          this.cargar(id);
        },
        error: (e) => {
          this.errorFormulario.set(
            e.error?.errors?.[0]?.msg ?? e.error?.message ?? 'No fue posible guardar el escenario.',
          );
          this.guardando.set(false);
        },
        complete: () => this.guardando.set(false),
      });
  }
  ayudaAccion(codigo: string): string {
    const ayudas: Record<string, string> = {
      GENERAR_ALERTA: 'Muestra una alerta cuando se incumple la regla.',
      EXIGIR_OBSERVACION: 'Obliga a registrar una explicación del incumplimiento.',
      MARCAR_NO_CUMPLE: 'Clasifica automáticamente el resultado como NO_CUMPLE.',
      BLOQUEAR_CONTINUIDAD: 'Impide continuar según la regla configurada.',
      SOLICITAR_ACCION_CORRECTIVA:
        'Crea una única acción correctiva para gestionar el incumplimiento.',
      VOLVER_A_MEDIR: 'Exige una nueva medición antes de cerrar la acción correctiva.',
      EXIGIR_EVIDENCIA: 'Exige adjuntar evidencia antes de cerrar la acción correctiva.',
    };
    return ayudas[codigo] ?? 'Comportamiento automático de la regla.';
  }
  cambiarEstado(regla: ReglaCalidad): void {
    this.errorFormulario.set(null);
    if (!regla.estado && !(regla.condiciones ?? []).some((condicion) => condicion.estado)) {
      this.errorFormulario.set(
        'Este escenario todavía no tiene una condición válida. Completa sus datos y usa “Guardar escenario”; el sistema lo activará al final.',
      );
      return;
    }
    const req = regla.estado
      ? this.api.desactivarRegla<ReglaCalidad>('reglas-calidad', regla.id)
      : this.api.actualizarRegla<ReglaCalidad>('reglas-calidad', regla.id, { estado: true });
    req.subscribe({
      next: () => {
        this.reglaActual.set(null);
        this.cargar();
      },
      error: (e) => {
        this.errorFormulario.set(
          e.error?.errors?.[0]?.msg ?? e.error?.message ?? 'No fue posible cambiar el estado.',
        );
      },
    });
  }
}
