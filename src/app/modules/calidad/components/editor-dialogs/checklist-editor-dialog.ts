import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule, MatCheckboxChange } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  CategoriaElemento,
  ChecklistSeccion,
  CriterioInspeccion,
  ElementoInspeccion,
} from '../../models/calidad.models';

export interface ChecklistDialogData {
  seccionId: string;
  checklist?: ChecklistSeccion;
  orden: number;
  criterios: CriterioInspeccion[];
  categorias: CategoriaElemento[];
  elementos: ElementoInspeccion[];
}

@Component({
  selector: 'app-checklist-editor-dialog',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data.checklist ? 'Editar checklist' : 'Agregar checklist' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline"
          ><mat-label>Nombre dentro del formato</mat-label><input matInput formControlName="nombre"
        /></mat-form-field>
        <mat-form-field appearance="outline"
          ><mat-label>Criterio que se aplicará</mat-label
          ><mat-select formControlName="criterioInspeccionId">
            @for (criterio of data.criterios; track criterio.id) {
              <mat-option [value]="criterio.id">{{ criterio.nombre }}</mat-option>
            }
          </mat-select></mat-form-field
        >
        <mat-form-field appearance="outline" class="full"
          ><mat-label>Descripción opcional</mat-label
          ><textarea matInput formControlName="descripcion"></textarea>
        </mat-form-field>
      </form>
      @if (criterioSeleccionado(); as criterio) {
        <div class="criterion-preview">
          <div>
            <span>Respuesta que cumple</span
            ><b>{{ criterio.resultadoEsperado === 'CUMPLE' ? 'Sí / Cumple' : 'No / No cumple' }}</b>
          </div>
          <div>
            <span>Si no cumple</span>
            <p>
              @for (accion of criterio.acciones || []; track accion.id) {
                @if (accion.estado) {
                  <b>{{ accion.tipoAccion?.nombre }}</b>
                }
              }
            </p>
          </div>
        </div>
      }
      <mat-form-field appearance="outline" class="category-select">
        <mat-label>Origen de la lista</mat-label>
        <mat-select [value]="modo()" (valueChange)="modo.set($event)">
          <mat-option value="FIJA">Lista fija</mat-option>
          <mat-option value="CATEGORIA">Por categoría</mat-option>
        </mat-select>
      </mat-form-field>
      @if (modo() === 'CATEGORIA') {
        <mat-form-field appearance="outline" class="category-select">
          <mat-label>Categoría de Elementos</mat-label>
          <mat-select [value]="categoria()" (valueChange)="categoria.set($event)" required>
            @for (item of data.categorias; track item.id) {
              @if (item.estado) { <mat-option [value]="item.id">{{ item.nombre }}</mat-option> }
            }
          </mat-select>
        </mat-form-field>
        <p>Al iniciar la inspección se guardará la lista de elementos activos de esta categoría.</p>
      } @else {
      <mat-form-field appearance="outline" class="category-select"
        ><mat-label>Categorías que desea incluir</mat-label
        ><mat-select
          multiple
          [value]="categoriasSeleccionadas()"
          (valueChange)="cambiarCategorias($event)"
        >
          @for (categoria of data.categorias; track categoria.id) {
            @if (categoria.estado) {
              <mat-option [value]="categoria.id">{{ categoria.nombre }}</mat-option>
            }
          }</mat-select
        ><mat-hint>Puede combinar equipos, utensilios, áreas y surtido.</mat-hint></mat-form-field
      >
      <section class="selector-head">
        <div>
          <h3>Elementos que debe revisar el inspector</h3>
          <p>La pregunta del criterio se mostrará una sola vez, encima de este grupo.</p>
        </div>
        <strong>{{ seleccionados().size }} seleccionados</strong>
      </section>
      <div class="selector-tools">
        <label
          ><mat-icon>search</mat-icon
          ><input
            placeholder="Buscar elemento"
            [ngModel]="busqueda()"
            (ngModelChange)="busqueda.set($event)" /></label
        ><mat-checkbox
          [checked]="todosVisiblesSeleccionados()"
          [indeterminate]="algunoVisibleSeleccionado() && !todosVisiblesSeleccionados()"
          (change)="alternarVisibles($event)"
          >Seleccionar todos los visibles</mat-checkbox
        >
      </div>
      <div class="category-list">
        @for (grupo of grupos(); track grupo.categoria.id) {
          <article>
            <header>
              <mat-checkbox
                [checked]="categoriaCompleta(grupo.elementos)"
                [indeterminate]="categoriaParcial(grupo.elementos)"
                (change)="alternarCategoria(grupo.elementos, $event)"
                ><b>{{ grupo.categoria.nombre }}</b></mat-checkbox
              ><span>{{ contar(grupo.elementos) }}/{{ grupo.elementos.length }}</span>
            </header>
            <div class="elements">
              @for (elemento of grupo.elementos; track elemento.id) {
                <mat-checkbox
                  [checked]="seleccionados().has(elemento.id)"
                  (change)="alternar(elemento.id, $event.checked)"
                  >{{ elemento.nombre }}</mat-checkbox
                >
              }
            </div>
          </article>
        } @empty {
          <div class="empty">Selecciona por lo menos una categoría para ver sus elementos.</div>
        }
      </div>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end"
      ><button mat-button mat-dialog-close>Cancelar</button
      ><button mat-flat-button color="primary" (click)="guardar()">
        Guardar checklist
      </button></mat-dialog-actions
    >
  `,
  styles: [
    `
      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px 14px;
        min-width: min(900px, 84vw);
      }
      .full {
        grid-column: 1/-1;
      }
      .criterion-preview {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 20px;
        margin: 0 0 14px;
        padding: 11px 13px;
        background: #f3faf6;
        border-radius: 9px;
      }
      .criterion-preview div {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .criterion-preview span {
        font-size: 11px;
        color: #567;
      }
      .criterion-preview p {
        display: flex;
        gap: 5px;
        flex-wrap: wrap;
        margin: 0;
      }
      .criterion-preview p b {
        padding: 3px 6px;
        background: #fff;
        border-radius: 5px;
        font-size: 11px;
      }
      .category-select {
        width: 100%;
      }
      .selector-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-top: 14px;
      }
      .selector-head h3,
      .selector-head p {
        margin: 0;
      }
      .selector-head p {
        color: #666;
        margin-top: 3px;
      }
      .selector-head strong {
        padding: 7px 11px;
        border-radius: 999px;
        background: #e9f2fb;
        color: #245e99;
        white-space: nowrap;
      }
      .selector-tools {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin: 15px 0;
      }
      .selector-tools label {
        display: flex;
        align-items: center;
        gap: 7px;
        flex: 1;
        max-width: 430px;
        padding: 9px 11px;
        border: 1px solid #ccc;
        border-radius: 8px;
      }
      .selector-tools input {
        border: 0;
        outline: 0;
        width: 100%;
        font: inherit;
      }
      .category-list {
        display: grid;
        gap: 10px;
        max-height: 390px;
        overflow: auto;
        padding-right: 4px;
      }
      .category-list article {
        border: 1px solid #ddd;
        border-radius: 10px;
        overflow: hidden;
      }
      .category-list article > header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 9px 13px;
        background: #f6f5f2;
      }
      .category-list header span {
        font-size: 12px;
        color: #666;
      }
      .elements {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 5px 12px;
        padding: 11px 15px;
      }
      .empty {
        padding: 35px;
        text-align: center;
        color: #777;
      }
      @media (max-width: 760px) {
        .form-grid,
        .elements,
        .criterion-preview {
          grid-template-columns: 1fr;
          min-width: 0;
        }
        .full {
          grid-column: 1;
        }
        .selector-head,
        .selector-tools {
          align-items: flex-start;
          flex-direction: column;
        }
      }
    `,
  ],
})
export class ChecklistEditorDialog {
  readonly data = inject<ChecklistDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<ChecklistEditorDialog>);
  private readonly fb = inject(FormBuilder);
  readonly busqueda = signal('');
  readonly modo = signal<'FIJA' | 'CATEGORIA'>(this.data.checklist?.categoriaElementoId ? 'CATEGORIA' : 'FIJA');
  readonly categoria = signal<string | null>(this.data.checklist?.categoriaElementoId ?? null);
  readonly categoriasSeleccionadas = signal<string[]>(this.categoriasIniciales());
  readonly seleccionados = signal(
    new Set(
      this.data.checklist
        ? (this.data.checklist.elementos ?? [])
            .filter((x) => x.estado)
            .map((x) => x.elementoInspeccionId)
        : [],
    ),
  );
  readonly form = this.fb.group({
    nombre: [this.data.checklist?.nombre ?? '', [Validators.required, Validators.minLength(2)]],
    criterioInspeccionId: [this.data.checklist?.criterioInspeccionId ?? '', Validators.required],
    descripcion: [this.data.checklist?.descripcion ?? ''],
  });
  readonly grupos = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    return this.data.categorias
      .filter((c) => c.estado && this.categoriasSeleccionadas().includes(c.id))
      .sort((a, b) => a.orden - b.orden)
      .map((categoria) => ({
        categoria,
        elementos: this.data.elementos
          .filter(
            (e) =>
              e.estado &&
              e.categoriaElementoId === categoria.id &&
              (!q || `${e.nombre} ${e.codigo}`.toLowerCase().includes(q)),
          )
          .sort((a, b) => a.orden - b.orden),
      }))
      .filter((grupo) => grupo.elementos.length);
  });
  readonly visibles = computed(() => this.grupos().flatMap((g) => g.elementos));
  readonly todosVisiblesSeleccionados = computed(
    () =>
      this.visibles().length > 0 && this.visibles().every((e) => this.seleccionados().has(e.id)),
  );
  readonly algunoVisibleSeleccionado = computed(() =>
    this.visibles().some((e) => this.seleccionados().has(e.id)),
  );
  criterioSeleccionado(): CriterioInspeccion | undefined {
    return this.data.criterios.find((c) => c.id === this.form.controls.criterioInspeccionId.value);
  }
  cambiarCategorias(ids: string[]): void {
    const anteriores = new Set(this.categoriasSeleccionadas());
    const siguientes = new Set(ids);
    for (const elemento of this.data.elementos.filter((e) => e.estado)) {
      if (!siguientes.has(elemento.categoriaElementoId)) this.alternar(elemento.id, false);
      else if (!anteriores.has(elemento.categoriaElementoId)) this.alternar(elemento.id, true);
    }
    this.categoriasSeleccionadas.set(ids);
  }
  alternar(id: string, activo: boolean): void {
    this.seleccionados.update((actual) => {
      const siguiente = new Set(actual);
      activo ? siguiente.add(id) : siguiente.delete(id);
      return siguiente;
    });
  }
  alternarVisibles(evento: MatCheckboxChange): void {
    for (const elemento of this.visibles()) this.alternar(elemento.id, evento.checked);
  }
  alternarCategoria(elementos: ElementoInspeccion[], evento: MatCheckboxChange): void {
    for (const elemento of elementos) this.alternar(elemento.id, evento.checked);
  }
  categoriaCompleta(elementos: ElementoInspeccion[]): boolean {
    return elementos.every((e) => this.seleccionados().has(e.id));
  }
  categoriaParcial(elementos: ElementoInspeccion[]): boolean {
    const total = this.contar(elementos);
    return total > 0 && total < elementos.length;
  }
  contar(elementos: ElementoInspeccion[]): number {
    return elementos.filter((e) => this.seleccionados().has(e.id)).length;
  }
  guardar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || (this.modo() === 'CATEGORIA' ? !this.categoria() : !this.seleccionados().size)) return;
    const value = this.form.getRawValue();
    this.ref.close({
      seccionFormatoId: this.data.seccionId,
      nombre: value.nombre?.trim(),
      criterioInspeccionId: value.criterioInspeccionId,
      descripcion: value.descripcion?.trim() || null,
      orden: this.data.checklist?.orden ?? this.data.orden,
      estado: this.data.checklist?.estado ?? true,
      categoriaElementoId: this.modo() === 'CATEGORIA' ? this.categoria() : null,
      elementoIds: this.modo() === 'FIJA' ? [...this.seleccionados()] : [],
    });
  }
  private categoriasIniciales(): string[] {
    if (!this.data.checklist) return [];
    const seleccionados = new Set(
      (this.data.checklist.elementos ?? []).map((x) => x.elementoInspeccionId),
    );
    return [
      ...new Set(
        this.data.elementos
          .filter((e) => seleccionados.has(e.id))
          .map((e) => e.categoriaElementoId),
      ),
    ];
  }
}
