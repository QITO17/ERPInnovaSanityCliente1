import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  CategoriaElemento,
  MaestroCalidad,
  MaestroConfig,
  TipoCampo,
  UnidadMedida,
} from '../../models/calidad.models';

export interface MaestroDialogData {
  config: MaestroConfig;
  registro?: MaestroCalidad;
  unidades: UnidadMedida[];
  tiposCampo: TipoCampo[];
  categorias: CategoriaElemento[];
  registros?: MaestroCalidad[];
  categoriaInicialId?: string | null;
}

@Component({
  selector: 'app-maestro-dialog',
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
  templateUrl: './maestro-dialog.component.html',
  styleUrl: './maestro-dialog.component.scss',
})
export class MaestroDialogComponent {
  readonly data = inject<MaestroDialogData>(MAT_DIALOG_DATA);
  get tituloFormulario(): string {
    const nombres: Record<string, [string, string]> = {
      'tipos-inspeccion': ['tipo de inspección', 'Nuevo'],
      'unidades-medida': ['unidad de medida', 'Nueva'],
      parametros: ['parámetro', 'Nuevo'],
      'campos-accion-correctiva': ['campo de acción correctiva', 'Nuevo'],
      'categorias-elemento': ['categoría de elementos', 'Nueva'],
      'elementos-inspeccion': ['elemento de inspección', 'Nuevo'],
      'niveles-severidad': ['nivel de severidad', 'Nuevo'],
      'tipos-accion': ['tipo de acción', 'Nuevo'],
    };
    const [nombre, nuevo] = nombres[this.data.config.key] ?? [
      this.data.config.titulo.toLocaleLowerCase('es'),
      'Nuevo',
    ];
    return `${this.data.registro ? 'Editar' : nuevo} ${nombre}`;
  }
  private readonly dialogRef = inject(MatDialogRef<MaestroDialogComponent>);
  private readonly fb = inject(FormBuilder);
  readonly form = this.fb.group({
    nombre: [this.data.registro?.nombre ?? '', [Validators.required, Validators.minLength(2)]],
    descripcion: [this.data.registro?.descripcion ?? ''],
    simbolo: [this.data.registro?.simbolo ?? ''],
    unidadMedidaId: [this.data.registro?.unidadMedidaId ?? (null as string | null)],
    tipoCampoId: [this.data.registro?.tipoCampoId ?? (null as string | null)],
    valorMinimo: [this.data.registro?.valorMinimo ?? (null as number | string | null)],
    valorMaximo: [this.data.registro?.valorMaximo ?? (null as number | string | null)],
    precisionDecimal: [
      this.data.registro?.precisionDecimal ?? (null as number | null),
      [Validators.min(0), Validators.max(10)],
    ],
    esObligatorioDefault: [this.data.registro?.esObligatorioDefault ?? false],
    bloquearAlGuardarDefault: [this.data.registro?.bloquearAlGuardarDefault ?? false],
    obligatorio: [this.data.registro?.obligatorio ?? false],
    permiteOpciones: [this.data.registro?.permiteOpciones ?? false],
    permiteUnidad: [this.data.registro?.permiteUnidad ?? false],
    orden: [
      this.data.registro?.orden ?? 0,
      [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)],
    ],
    categoriaElementoId: [
      (this.data.registro as MaestroCalidad & { categoriaElementoId?: string })
        ?.categoriaElementoId ??
        this.data.categoriaInicialId ??
        (null as string | null),
    ],
    estado: [this.data.registro?.estado ?? true],
  });

  constructor() {
    if (this.data.config.camposExtra.includes('simbolo'))
      this.form.controls.simbolo.addValidators(Validators.required);
    if (this.esParametro) this.form.controls.tipoCampoId.addValidators(Validators.required);
    if (this.data.config.camposExtra.includes('categoriaElementoId'))
      this.form.controls.categoriaElementoId.addValidators(Validators.required);
    if (this.esElemento && !this.data.registro) {
      this.usarSiguiente();
      this.form.controls.categoriaElementoId.valueChanges
        .pipe(takeUntilDestroyed(inject(DestroyRef)))
        .subscribe(() => {
          if (this.form.controls.orden.pristine) this.usarSiguiente();
        });
    }
  }
  get esElemento(): boolean {
    return this.data.config.key === 'elementos-inspeccion';
  }
  siguienteOrden(): number {
    const categoriaId = this.form.controls.categoriaElementoId.value;
    return (
      Math.max(
        0,
        ...(this.data.registros ?? [])
          .filter((r) => r.categoriaElementoId === categoriaId)
          .map((r) => Number(r.orden) || 0),
      ) + 1
    );
  }
  usarSiguiente(): void {
    this.form.controls.orden.setValue(this.siguienteOrden());
    this.form.controls.orden.markAsPristine();
  }

  get esParametro(): boolean {
    return this.data.config.camposExtra.includes('configuracionParametro');
  }
  get tipoSeleccionado(): TipoCampo | undefined {
    return this.data.tiposCampo.find((tipo) => tipo.id === this.form.controls.tipoCampoId.value);
  }

  guardar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const raw = this.form.getRawValue();
    const extrasParametro = this.esParametro
      ? [
          'tipoCampoId',
          'unidadMedidaId',
          'valorMinimo',
          'valorMaximo',
          'precisionDecimal',
          'esObligatorioDefault',
          'bloquearAlGuardarDefault',
        ]
      : [];
    const permitido = new Set([
      'nombre',
      'descripcion',
      'estado',
      ...this.data.config.camposExtra,
      ...extrasParametro,
    ]);
    const body = Object.fromEntries(
      Object.entries(raw).filter(([key]) => permitido.has(key)),
    ) as Partial<MaestroCalidad>;
    body.nombre = body.nombre?.trim();
    body.descripcion = body.descripcion?.trim() || null;
    if (
      this.esParametro &&
      body.valorMinimo != null &&
      body.valorMaximo != null &&
      Number(body.valorMinimo) > Number(body.valorMaximo)
    ) {
      this.form.controls.valorMaximo.setErrors({ rango: true });
      return;
    }
    this.dialogRef.close(body);
  }
}
