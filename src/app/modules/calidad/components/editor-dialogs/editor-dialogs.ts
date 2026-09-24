import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  AccionRegla,
  CampoFormato,
  CondicionRegla,
  MaestroCalidad,
  NivelSeveridad,
  OpcionCampo,
  ParametroCalidad,
  ReglaCalidad,
  SeccionFormato,
  TipoAccion,
  TipoCampo,
  UnidadMedida,
} from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';
import { EstadoChipComponent } from '../estado-chip/estado-chip.component';

export interface SeccionDialogData {
  versionId: string;
  seccion?: SeccionFormato;
  orden: number;
}
@Component({
  selector: 'app-seccion-editor-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `<h2 mat-dialog-title>{{ data.seccion ? 'Editar' : 'Nueva' }} sección</h2>
    <mat-dialog-content
      ><form class="dialog-grid" [formGroup]="form">
        <mat-form-field appearance="outline"
          ><mat-label>Nombre</mat-label><input matInput formControlName="nombre" /></mat-form-field
        ><mat-form-field appearance="outline"
          ><mat-label>Orden</mat-label
          ><input matInput type="number" formControlName="orden" /></mat-form-field
        ><mat-form-field appearance="outline" class="full"
          ><mat-label>Descripción</mat-label
          ><textarea matInput formControlName="descripcion"></textarea></mat-form-field
        ><mat-checkbox formControlName="estado">Activa</mat-checkbox>
      </form></mat-dialog-content
    ><mat-dialog-actions align="end"
      ><button mat-button mat-dialog-close>Cancelar</button
      ><button mat-flat-button color="primary" (click)="guardar()">
        Guardar
      </button></mat-dialog-actions
    >`,
  styles: [
    `
      .dialog-grid {
        display: grid;
        grid-template-columns: 2fr 1fr;
        gap: 8px 16px;
        min-width: 520px;
        padding-top: 8px;
      }
      .full {
        grid-column: 1/-1;
      }
      @media (max-width: 600px) {
        .dialog-grid {
          min-width: 0;
          grid-template-columns: 1fr;
        }
        .full {
          grid-column: auto;
        }
      }
    `,
  ],
})
export class SeccionEditorDialog {
  readonly data = inject<SeccionDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<SeccionEditorDialog>);
  private readonly fb = inject(FormBuilder);
  readonly form = this.fb.group({
    nombre: [this.data.seccion?.nombre ?? '', Validators.required],
    descripcion: [this.data.seccion?.descripcion ?? ''],
    orden: [this.data.seccion?.orden ?? this.data.orden, [Validators.required, Validators.min(0)]],
    estado: [this.data.seccion?.estado ?? true],
  });
  guardar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.ref.close({ ...this.form.getRawValue(), versionFormatoId: this.data.versionId });
  }
}

export interface CampoDialogData {
  seccionId: string;
  campo?: CampoFormato;
  orden: number;
  tipos: TipoCampo[];
  parametros: ParametroCalidad[];
  unidades: UnidadMedida[];
  camposVersion: CampoFormato[];
}
@Component({
  selector: 'app-campo-editor-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './campo-editor-dialog.html',
  styleUrl: './editor-dialogs.scss',
})
export class CampoEditorDialog {
  readonly data = inject<CampoDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<CampoEditorDialog>);
  private readonly fb = inject(FormBuilder);
  private readonly snack = inject(MatSnackBar);

  readonly form = this.fb.group({
    etiqueta: [this.data.campo?.etiqueta ?? ''],
    descripcion: [this.data.campo?.descripcion ?? ''],
    textoAyuda: [this.data.campo?.textoAyuda ?? ''],
    parametroCalidadId: [this.data.campo?.parametroCalidadId ?? (null as string | null)],
    codigo: [this.data.campo?.codigo ?? ''],
    esCalculado: [this.data.campo?.esCalculado ?? false],
    campoNumeradorId: [this.data.campo?.campoNumeradorId ?? (null as string | null)],
    campoDenominadorId: [this.data.campo?.campoDenominadorId ?? (null as string | null)],
    multiplicador: [Number(this.data.campo?.multiplicador ?? 100), Validators.min(0.000001)],
    orden: [this.data.campo?.orden ?? this.data.orden, [Validators.required, Validators.min(0)]],
    estado: [this.data.campo?.estado ?? true],
  });

  get parametro(): ParametroCalidad | undefined {
    return this.data.parametros.find(
      (parametro) => parametro.id === this.form.controls.parametroCalidadId.value,
    );
  }

  get reglasHeredadas(): ReglaCalidad[] {
    return (this.parametro?.reglas ?? []).filter((regla) => regla.estado);
  }

  get camposNumericos(): CampoFormato[] {
    return this.data.camposVersion.filter(
      (campo) =>
        campo.id !== this.data.campo?.id &&
        campo.estado &&
        campo.tipoCampo?.codigo === 'NUMERO' &&
        !campo.esCalculado,
    );
  }

  get parametrosNumericos(): ParametroCalidad[] {
    return this.data.parametros.filter(
      (parametro) => parametro.estado && parametro.tipoCampo?.codigo === 'NUMERO',
    );
  }

  guardar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.snack.open('Revisa los campos marcados antes de guardar.', 'Cerrar', {
        duration: 4000,
      });
      return;
    }

    const valor = this.form.getRawValue();
    if (valor.esCalculado) {
      if (!valor.parametroCalidadId) {
        this.snack.open('Selecciona el parámetro numérico que representa el cálculo.', 'Cerrar', {
          duration: 4000,
        });
        return;
      }
      if (!valor.campoNumeradorId || !valor.campoDenominadorId) {
        this.snack.open('Selecciona el numerador y el denominador.', 'Cerrar', {
          duration: 4000,
        });
        return;
      }
      if (valor.campoNumeradorId === valor.campoDenominadorId) {
        this.snack.open('Numerador y denominador deben ser campos diferentes.', 'Cerrar', {
          duration: 4000,
        });
        return;
      }
    } else if (!valor.parametroCalidadId) {
      this.snack.open('Selecciona un parámetro de calidad.', 'Cerrar', { duration: 4000 });
      return;
    }
    this.ref.close({
      parametroCalidadId: valor.parametroCalidadId,
      codigo: undefined,
      etiqueta: valor.etiqueta?.trim() || undefined,
      descripcion: valor.descripcion?.trim() || null,
      textoAyuda: valor.textoAyuda?.trim() || null,
      orden: valor.orden,
      estado: valor.estado,
      seccionFormatoId: this.data.seccionId,
      esCalculado: valor.esCalculado,
      campoNumeradorId: valor.esCalculado ? valor.campoNumeradorId : null,
      campoDenominadorId: valor.esCalculado ? valor.campoDenominadorId : null,
      multiplicador: valor.esCalculado ? valor.multiplicador : 100,
    });
  }
}

export interface OpcionesDialogData {
  campo: CampoFormato;
  readonly: boolean;
}
@Component({
  selector: 'app-opciones-editor-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    EstadoChipComponent,
  ],
  templateUrl: './opciones-editor-dialog.html',
  styleUrl: './editor-dialogs.scss',
})
export class OpcionesEditorDialog implements OnInit {
  readonly data = inject<OpcionesDialogData>(MAT_DIALOG_DATA);
  private readonly api = inject(CalidadApiService);
  private readonly snack = inject(MatSnackBar);
  private readonly fb = inject(FormBuilder);
  readonly opciones = signal<OpcionCampo[]>([]);
  readonly editando = signal<OpcionCampo | null>(null);
  readonly form = this.fb.group({
    valor: ['', Validators.required],
    etiqueta: ['', Validators.required],
    orden: [1, [Validators.required, Validators.min(0)]],
    estado: [true],
  });
  ngOnInit(): void {
    this.cargar();
  }
  cargar(): void {
    this.api
      .listar<OpcionCampo>('opciones-campo')
      .subscribe((r) =>
        this.opciones.set(
          r.data
            .filter((o) => o.campoFormatoId === this.data.campo.id)
            .sort((a, b) => a.orden - b.orden),
        ),
      );
  }
  seleccionar(o: OpcionCampo): void {
    this.editando.set(o);
    this.form.patchValue(o);
  }
  nuevo(): void {
    this.editando.set(null);
    this.form.reset({ valor: '', etiqueta: '', orden: this.opciones().length + 1, estado: true });
  }
  guardar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.data.readonly) return;
    const actual = this.editando();
    const raw = this.form.getRawValue();
    const body: Partial<OpcionCampo> = {
      valor: raw.valor!,
      etiqueta: raw.etiqueta!,
      orden: raw.orden!,
      estado: raw.estado!,
      campoFormatoId: this.data.campo.id,
    };
    const req = actual
      ? this.api.actualizar<OpcionCampo>('opciones-campo', actual.id, body)
      : this.api.crear<OpcionCampo>('opciones-campo', body);
    req.subscribe({
      next: (r) => {
        this.snack.open(r.message || 'Opción guardada.', 'Cerrar', { duration: 2200 });
        this.nuevo();
        this.cargar();
      },
      error: (e) =>
        this.snack.open(e.error?.message ?? 'No fue posible guardar.', 'Cerrar', {
          duration: 4000,
        }),
    });
  }
  estado(o: OpcionCampo): void {
    if (this.data.readonly) return;
    const req = o.estado
      ? this.api.desactivar<OpcionCampo>('opciones-campo', o.id)
      : this.api.actualizar<OpcionCampo>('opciones-campo', o.id, { estado: true });
    req.subscribe(() => this.cargar());
  }
  mover(o: OpcionCampo, d: number): void {
    const lista = this.opciones();
    const i = lista.indexOf(o),
      j = i + d;
    if (j < 0 || j >= lista.length) return;
    const otro = lista[j];
    this.api
      .actualizar<OpcionCampo>('opciones-campo', o.id, { orden: otro.orden })
      .subscribe(() =>
        this.api
          .actualizar<OpcionCampo>('opciones-campo', otro.id, { orden: o.orden })
          .subscribe(() => this.cargar()),
      );
  }
}

export interface ReglasDialogData {
  campo: CampoFormato;
  readonly: boolean;
  severidades: NivelSeveridad[];
  tiposAccion: TipoAccion[];
}
@Component({
  selector: 'app-reglas-editor-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './reglas-editor-dialog.html',
  styleUrl: './editor-dialogs.scss',
})
export class ReglasEditorDialog implements OnInit {
  readonly data = inject<ReglasDialogData>(MAT_DIALOG_DATA);
  private readonly api = inject(CalidadApiService);
  private readonly snack = inject(MatSnackBar);
  private readonly fb = inject(FormBuilder);
  readonly reglas = signal<ReglaCalidad[]>([]);
  readonly seleccionada = signal<ReglaCalidad | null>(null);
  readonly condiciones = signal<CondicionRegla[]>([]);
  readonly acciones = signal<AccionRegla[]>([]);
  readonly condicionEditando = signal<CondicionRegla | null>(null);
  readonly accionEditando = signal<AccionRegla | null>(null);
  readonly reglaForm = this.fb.group({
    codigo: ['', [Validators.required, Validators.pattern(/^[A-Z0-9_-]{2,30}$/)]],
    nombre: ['', Validators.required],
    descripcion: [''],
    nivelSeveridadId: [null as string | null],
    mensajeIncumplimiento: [''],
    operadorLogico: ['AND' as 'AND' | 'OR'],
    estado: [true],
  });
  readonly condicionForm = this.fb.group({
    tipoCondicion: ['RANGO' as CondicionRegla['tipoCondicion'], Validators.required],
    operador: ['ENTRE' as CondicionRegla['operador'], Validators.required],
    valor1: [''],
    valor2: [''],
    lista: [''],
    orden: [1, [Validators.required, Validators.min(0)]],
    estado: [true],
  });
  readonly accionForm = this.fb.group({
    tipoAccionId: ['', Validators.required],
    orden: [1, [Validators.required, Validators.min(0)]],
    estado: [true],
  });
  readonly tiposCondicion: CondicionRegla['tipoCondicion'][] = [
    'RANGO',
    'VALOR_EXACTO',
    'LISTA',
    'OBLIGATORIO',
  ];
  readonly operadores: CondicionRegla['operador'][] = [
    'IGUAL',
    'DIFERENTE',
    'MAYOR_QUE',
    'MAYOR_IGUAL',
    'MENOR_QUE',
    'MENOR_IGUAL',
    'ENTRE',
    'FUERA_DE_RANGO',
    'EN_LISTA',
    'NO_EN_LISTA',
    'VACIO',
    'NO_VACIO',
  ];
  describirCondicion(c: CondicionRegla): string {
    const etiquetas: Record<CondicionRegla['operador'], string> = {
      IGUAL: 'es igual a',
      DIFERENTE: 'es diferente de',
      MAYOR_QUE: 'es mayor que',
      MAYOR_IGUAL: 'es mayor o igual que',
      MENOR_QUE: 'es menor que',
      MENOR_IGUAL: 'es menor o igual que',
      ENTRE: 'está entre',
      FUERA_DE_RANGO: 'está fuera del rango',
      EN_LISTA: 'está en la lista',
      NO_EN_LISTA: 'no está en la lista',
      VACIO: 'está vacío',
      NO_VACIO: 'tiene un valor',
    };
    const valor = (v: string | null | undefined) =>
      v === 'true' ? 'Sí' : v === 'false' ? 'No' : (v ?? '');
    if (['VACIO', 'NO_VACIO'].includes(c.operador)) return etiquetas[c.operador];
    if (['ENTRE', 'FUERA_DE_RANGO'].includes(c.operador))
      return `${etiquetas[c.operador]} ${valor(c.valor1)} y ${valor(c.valor2)}`;
    return `${etiquetas[c.operador]} ${valor(c.valor1)}`;
  }
  accionesActivas(r: ReglaCalidad): AccionRegla[] {
    return (r.acciones ?? []).filter((a) => a.estado);
  }
  ngOnInit(): void {
    this.cargarReglas();
  }
  cargarReglas(): void {
    this.api.listarReglas<ReglaCalidad>('reglas-calidad').subscribe((r) => {
      this.reglas.set(
        r.data.filter((x) => x.parametroCalidadId === this.data.campo.parametroCalidadId),
      );
      const actual = this.seleccionada();
      if (actual) {
        const nuevo = this.reglas().find((x) => x.id === actual.id);
        if (nuevo) this.seleccionar(nuevo);
      }
    });
  }
  nuevaRegla(): void {
    this.seleccionada.set(null);
    this.condiciones.set([]);
    this.acciones.set([]);
    this.reglaForm.reset({
      codigo: '',
      nombre: '',
      descripcion: '',
      nivelSeveridadId: null,
      mensajeIncumplimiento: '',
      operadorLogico: 'AND',
      estado: true,
    });
  }
  seleccionar(r: ReglaCalidad): void {
    this.seleccionada.set(r);
    this.reglaForm.patchValue(r);
    this.api
      .listarReglas<CondicionRegla>('condiciones-regla')
      .subscribe((x) =>
        this.condiciones.set(
          x.data.filter((c) => c.reglaCalidadId === r.id).sort((a, b) => a.orden - b.orden),
        ),
      );
    this.api
      .listarReglas<AccionRegla>('acciones-regla')
      .subscribe((x) =>
        this.acciones.set(
          x.data.filter((a) => a.reglaCalidadId === r.id).sort((a, b) => a.orden - b.orden),
        ),
      );
    this.nuevaCondicion();
    this.nuevaAccion();
  }
  guardarRegla(): void {
    this.reglaForm.markAllAsTouched();
    if (this.reglaForm.invalid || this.data.readonly) return;
    const actual = this.seleccionada();
    const raw = this.reglaForm.getRawValue();
    const body: Partial<ReglaCalidad> = {
      codigo: raw.codigo!.toUpperCase(),
      nombre: raw.nombre!,
      descripcion: raw.descripcion || null,
      nivelSeveridadId: raw.nivelSeveridadId,
      mensajeIncumplimiento: raw.mensajeIncumplimiento || null,
      operadorLogico: raw.operadorLogico!,
      estado: raw.estado!,
      campoFormatoId: this.data.campo.id,
    };
    const req = actual
      ? this.api.actualizarRegla<ReglaCalidad>('reglas-calidad', actual.id, body)
      : this.api.crearRegla<ReglaCalidad>('reglas-calidad', body);
    req.subscribe({
      next: (r) => {
        this.snack.open(r.message || 'Regla guardada.', 'Cerrar', { duration: 2200 });
        this.seleccionar(r.data);
        this.cargarReglas();
      },
      error: (e) =>
        this.snack.open(e.error?.message ?? 'No fue posible guardar la regla.', 'Cerrar', {
          duration: 4000,
        }),
    });
  }
  nuevaCondicion(): void {
    this.condicionEditando.set(null);
    this.condicionForm.reset({
      tipoCondicion: 'RANGO',
      operador: 'ENTRE',
      valor1: '',
      valor2: '',
      lista: '',
      orden: this.condiciones().length + 1,
      estado: true,
    });
  }
  editarCondicion(c: CondicionRegla): void {
    this.condicionEditando.set(c);
    this.condicionForm.patchValue({
      ...c,
      lista: Array.isArray(c.valorJson) ? c.valorJson.join(', ') : '',
    });
  }
  guardarCondicion(): void {
    const regla = this.seleccionada();
    this.condicionForm.markAllAsTouched();
    if (!regla || this.condicionForm.invalid || this.data.readonly) return;
    const raw = this.condicionForm.getRawValue();
    const lista =
      raw.lista
        ?.split(',')
        .map((v) => v.trim())
        .filter(Boolean) ?? [];
    const body = {
      reglaCalidadId: regla.id,
      tipoCondicion: raw.tipoCondicion!,
      operador: raw.operador!,
      valor1: raw.valor1 || null,
      valor2: raw.valor2 || null,
      valorJson: lista.length ? lista : null,
      orden: raw.orden!,
      estado: raw.estado!,
    };
    const actual = this.condicionEditando();
    const req = actual
      ? this.api.actualizarRegla<CondicionRegla>('condiciones-regla', actual.id, body)
      : this.api.crearRegla<CondicionRegla>('condiciones-regla', body);
    req.subscribe(() => this.seleccionar(regla));
  }
  nuevaAccion(): void {
    this.accionEditando.set(null);
    this.accionForm.reset({ tipoAccionId: '', orden: this.acciones().length + 1, estado: true });
  }
  editarAccion(a: AccionRegla): void {
    this.accionEditando.set(a);
    this.accionForm.patchValue(a);
  }
  guardarAccion(): void {
    const regla = this.seleccionada();
    this.accionForm.markAllAsTouched();
    if (!regla || this.accionForm.invalid || this.data.readonly) return;
    const raw = this.accionForm.getRawValue();
    const body: Partial<AccionRegla> = {
      tipoAccionId: raw.tipoAccionId!,
      orden: raw.orden!,
      estado: raw.estado!,
      reglaCalidadId: regla.id,
      configuracion: null,
    };
    const actual = this.accionEditando();
    const req = actual
      ? this.api.actualizarRegla<AccionRegla>('acciones-regla', actual.id, body)
      : this.api.crearRegla<AccionRegla>('acciones-regla', body);
    req.subscribe(() => this.seleccionar(regla));
  }
  estadoRegla(r: ReglaCalidad): void {
    if (this.data.readonly) return;
    const req = r.estado
      ? this.api.desactivarRegla<ReglaCalidad>('reglas-calidad', r.id)
      : this.api.actualizarRegla<ReglaCalidad>('reglas-calidad', r.id, { estado: true });
    req.subscribe(() => this.cargarReglas());
  }
}
