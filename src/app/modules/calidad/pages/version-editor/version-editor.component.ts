import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import Swal from 'sweetalert2';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { SessionService } from '../../../../core/auth/session.service';
import { EstadoChipComponent } from '../../components/estado-chip/estado-chip.component';
import {
  CampoDialogData,
  CampoEditorDialog,
  OpcionesEditorDialog,
  ReglasEditorDialog,
  SeccionEditorDialog,
} from '../../components/editor-dialogs/editor-dialogs';
import { ChecklistEditorDialog } from '../../components/editor-dialogs/checklist-editor-dialog';
import {
  AccionCriterio,
  AccionRegla,
  CampoFormato,
  CategoriaElemento,
  ChecklistSeccion,
  CondicionRegla,
  CriterioInspeccion,
  ElementoInspeccion,
  MaestroCalidad,
  NivelSeveridad,
  ParametroCalidad,
  ReglaCalidad,
  SeccionFormato,
  TipoAccion,
  TipoCampo,
  UnidadMedida,
  VersionFormato,
} from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';

@Component({
  selector: 'app-version-editor',
  standalone: true,
  imports: [
    MatButtonModule,
    MatExpansionModule,
    MatIconModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatTabsModule,
    MatTooltipModule,
    AppHeader,
    AppFooter,
    EstadoChipComponent,
  ],
  templateUrl: './version-editor.component.html',
  styleUrl: './version-editor.component.scss',
})
export class VersionEditorComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(CalidadApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly session = inject(SessionService);
  readonly formatoId = this.route.snapshot.paramMap.get('formatoId')!;
  readonly versionId = this.route.snapshot.paramMap.get('versionId')!;
  readonly version = signal<VersionFormato | null>(null);
  readonly loading = signal(true);
  readonly publishing = signal(false);
  readonly tipos = signal<TipoCampo[]>([]);
  readonly parametros = signal<ParametroCalidad[]>([]);
  readonly unidades = signal<UnidadMedida[]>([]);
  readonly severidades = signal<NivelSeveridad[]>([]);
  readonly tiposAccion = signal<TipoAccion[]>([]);
  readonly criterios = signal<CriterioInspeccion[]>([]);
  readonly categorias = signal<CategoriaElemento[]>([]);
  readonly elementos = signal<ElementoInspeccion[]>([]);
  readonly readonly = computed(() => this.version()?.estadoVersion !== 'BORRADOR');
  readonly secciones = computed(() =>
    (this.version()?.secciones ?? []).filter((s) => s.estado).sort((a, b) => a.orden - b.orden),
  );
  readonly elementosOcultos = computed(() => {
    const todas = this.version()?.secciones ?? [];
    const secciones = todas.filter((s) => !s.estado).length;
    let campos = 0,
      checklists = 0,
      reglas = 0,
      detalles = 0;
    const reglasContadas = new Set<string>();
    for (const s of todas.filter((x) => x.estado)) {
      for (const c of s.campos ?? []) {
        if (!c.estado || c.parametro?.estado === false) {
          campos++;
          continue;
        }
        for (const r of c.parametro?.reglas ?? []) {
          if (reglasContadas.has(r.id)) continue;
          reglasContadas.add(r.id);
          if (!r.estado) {
            reglas++;
            continue;
          }
          detalles +=
            (r.condiciones ?? []).filter((x) => !x.estado).length +
            (r.acciones ?? []).filter((x) => !x.estado).length;
        }
      }
      checklists += (s.checklists ?? []).filter(
        (c) => !c.estado || c.criterio?.estado === false,
      ).length;
    }
    return {
      secciones,
      campos,
      checklists,
      reglas,
      detalles,
      total: secciones + campos + checklists + reglas + detalles,
    };
  });
  ngOnInit(): void {
    this.cargarCatalogos();
    this.cargar();
  }
  puede(dominio: 'calidad' | 'reglas', accion: string): boolean {
    return this.session.hasPermission(`${dominio}.${accion}`);
  }
  volver(): void {
    this.router.navigate(['/calidad/formatos', this.formatoId]);
  }
  cargarCatalogos(): void {
    this.api
      .listar<TipoCampo>('tipos-campo')
      .subscribe((r) => this.tipos.set(r.data.filter((x) => x.estado)));
    this.api
      .listar<ParametroCalidad>('parametros')
      .subscribe((r) => this.parametros.set(r.data.filter((x) => x.estado)));
    this.api
      .listar<UnidadMedida>('unidades-medida')
      .subscribe((r) => this.unidades.set(r.data.filter((x) => x.estado)));
    this.api
      .listar<NivelSeveridad>('niveles-severidad')
      .subscribe((r) => this.severidades.set(r.data.filter((x) => x.estado)));
    this.api
      .listar<TipoAccion>('tipos-accion')
      .subscribe((r) => this.tiposAccion.set(r.data.filter((x) => x.estado)));
    this.api
      .listar<CriterioInspeccion>('criterios-inspeccion')
      .subscribe((r) => this.criterios.set(r.data.filter((x) => x.estado)));
    this.api
      .listar<CategoriaElemento>('categorias-elemento')
      .subscribe((r) => this.categorias.set(r.data.filter((x) => x.estado)));
    this.api.listarElementos({ estado: true }).subscribe((r) => this.elementos.set(r.data));
  }
  cargar(): void {
    this.loading.set(true);
    this.api.obtenerVersionCompleta(this.versionId).subscribe({
      next: (r) => {
        if (r.data.formatoCalidadId !== this.formatoId) {
          this.snack.open('La versión no pertenece al formato indicado.', 'Cerrar', {
            duration: 4000,
          });
          this.volver();
          return;
        }
        this.version.set(r.data);
      },
      error: () => this.volver(),
      complete: () => this.loading.set(false),
    });
  }
  abrirSeccion(s?: SeccionFormato): void {
    const v = this.version();
    if (!v || this.readonly()) return;
    this.dialog
      .open(SeccionEditorDialog, {
        width: '650px',
        maxWidth: '95vw',
        disableClose: true,
        data: { versionId: v.id, seccion: s, orden: (v.secciones?.length ?? 0) + 1 },
      })
      .afterClosed()
      .subscribe((b?: Partial<SeccionFormato>) => {
        if (!b) return;
        const req = s
          ? this.api.actualizar<SeccionFormato>('secciones-formato', s.id, b)
          : this.api.crear<SeccionFormato>('secciones-formato', b);
        req.subscribe({
          next: (r) => {
            this.snack.open(r.message || 'Sección guardada.', 'Cerrar', { duration: 2200 });
            this.cargar();
          },
          error: (e) =>
            this.snack.open(e.error?.message ?? 'No fue posible guardar.', 'Cerrar', {
              duration: 4000,
            }),
        });
      });
  }
  abrirCampo(s: SeccionFormato, c?: CampoFormato): void {
    if (this.readonly()) return;
    const data: CampoDialogData = {
      seccionId: s.id,
      campo: c,
      orden: (s.campos?.length ?? 0) + 1,
      tipos: this.tipos(),
      parametros: this.parametros(),
      unidades: this.unidades(),
      camposVersion: (this.version()?.secciones ?? []).flatMap((seccion) => seccion.campos ?? []),
    };
    this.dialog
      .open(CampoEditorDialog, { width: '900px', maxWidth: '96vw', disableClose: true, data })
      .afterClosed()
      .subscribe((b?: Partial<CampoFormato>) => {
        if (!b) return;
        const req = c
          ? this.api.actualizar<CampoFormato>('campos-formato', c.id, b)
          : this.api.crear<CampoFormato>('campos-formato', b);
        req.subscribe({
          next: (r) => {
            this.snack.open(r.message || 'Campo guardado.', 'Cerrar', { duration: 2200 });
            this.cargar();
          },
          error: (e) =>
            this.snack.open(e.error?.message ?? 'No fue posible guardar el campo.', 'Cerrar', {
              duration: 4000,
            }),
        });
      });
  }
  abrirChecklist(s: SeccionFormato, checklist?: ChecklistSeccion): void {
    if (this.readonly()) return;
    this.dialog
      .open(ChecklistEditorDialog, {
        width: '1050px',
        maxWidth: '97vw',
        disableClose: true,
        data: {
          seccionId: s.id,
          checklist,
          orden:
            Math.max(
              0,
              ...(s.campos ?? []).map((x) => x.orden),
              ...(s.checklists ?? []).map((x) => x.orden),
            ) + 1,
          criterios: this.criterios(),
          categorias: this.categorias(),
          elementos: this.elementos(),
        },
      })
      .afterClosed()
      .subscribe((b?: Partial<ChecklistSeccion>) => {
        if (!b) return;
        const req = checklist
          ? this.api.actualizar<ChecklistSeccion>('checklists-seccion', checklist.id, b)
          : this.api.crear<ChecklistSeccion>('checklists-seccion', b);
        req.subscribe({
          next: (r) => {
            this.snack.open(r.message || 'Checklist guardado.', 'Cerrar', { duration: 2500 });
            this.cargar();
          },
          error: (e) =>
            this.snack.open(e.error?.message ?? 'No fue posible guardar el checklist.', 'Cerrar', {
              duration: 4500,
            }),
        });
      });
  }
  opciones(c: CampoFormato): void {
    this.dialog
      .open(OpcionesEditorDialog, {
        width: '850px',
        maxWidth: '96vw',
        disableClose: true,
        data: { campo: c, readonly: this.readonly() || !this.puede('calidad', 'editar') },
      })
      .afterClosed()
      .subscribe(() => this.cargar());
  }
  reglas(c: CampoFormato): void {
    this.dialog
      .open(ReglasEditorDialog, {
        width: '1200px',
        maxWidth: '98vw',
        disableClose: true,
        data: {
          campo: c,
          readonly: true,
          severidades: this.severidades(),
          tiposAccion: this.tiposAccion(),
        },
      })
      .afterClosed()
      .subscribe(() => this.cargar());
  }
  async desactivarSeccion(s: SeccionFormato): Promise<void> {
    if (this.readonly()) return;
    const x = await Swal.fire({
      title: '¿Desactivar sección?',
      text: s.nombre,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Desactivar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#c53633',
    });
    if (x.isConfirmed)
      this.api.desactivar<SeccionFormato>('secciones-formato', s.id).subscribe(() => this.cargar());
  }
  async desactivarCampo(c: CampoFormato): Promise<void> {
    if (this.readonly()) return;
    const x = await Swal.fire({
      title: '¿Desactivar campo?',
      text: c.etiqueta,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Desactivar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#c53633',
    });
    if (x.isConfirmed)
      this.api.desactivar<CampoFormato>('campos-formato', c.id).subscribe(() => this.cargar());
  }
  async desactivarChecklist(c: ChecklistSeccion): Promise<void> {
    if (this.readonly()) return;
    const x = await Swal.fire({
      title: '¿Desactivar checklist?',
      text: c.nombre,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Desactivar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#c53633',
    });
    if (x.isConfirmed)
      this.api
        .desactivar<ChecklistSeccion>('checklists-seccion', c.id)
        .subscribe(() => this.cargar());
  }
  moverSeccion(s: SeccionFormato, d: number): void {
    this.mover(this.secciones(), s, d, 'secciones-formato');
  }
  moverCampo(s: SeccionFormato, c: CampoFormato, d: number): void {
    this.mover(
      (s.campos ?? []).filter((x) => x.estado).sort((a, b) => a.orden - b.orden),
      c,
      d,
      'campos-formato',
    );
  }
  private mover<T extends MaestroCalidad | SeccionFormato | CampoFormato>(
    lista: T[],
    actual: T,
    d: number,
    recurso: 'secciones-formato' | 'campos-formato',
  ): void {
    if (this.readonly()) return;
    const i = lista.indexOf(actual),
      j = i + d;
    if (j < 0 || j >= lista.length) return;
    const otro = lista[j];
    this.api
      .actualizar(recurso, actual.id, { orden: otro.orden })
      .subscribe(() =>
        this.api
          .actualizar(recurso, otro.id, { orden: actual.orden })
          .subscribe(() => this.cargar()),
      );
  }
  permiteOpciones(c: CampoFormato): boolean {
    return (
      c.tipoCampo?.permiteOpciones === true ||
      ['SELECCION_UNICA', 'SELECCION_MULTIPLE'].includes(c.tipoCampo?.codigo ?? '')
    );
  }
  camposVisibles(s: SeccionFormato): CampoFormato[] {
    return (s.campos ?? [])
      .filter((c) => c.estado && c.parametro?.estado !== false)
      .sort((a, b) => a.orden - b.orden);
  }
  esObligatorio(c: CampoFormato): boolean {
    return c.parametro?.esObligatorioDefault ?? c.esObligatorio;
  }
  seBloquea(c: CampoFormato): boolean {
    return c.parametro?.bloquearAlGuardarDefault ?? c.bloquearAlGuardar;
  }
  checklistsVisibles(s: SeccionFormato): ChecklistSeccion[] {
    return (s.checklists ?? [])
      .filter((c) => c.estado && c.criterio?.estado !== false)
      .sort((a, b) => a.orden - b.orden);
  }
  hayContenidoVisible(): boolean {
    return this.secciones().some(
      (s) => this.camposVisibles(s).length > 0 || this.checklistsVisibles(s).length > 0,
    );
  }
  reglasVisibles(c: CampoFormato): ReglaCalidad[] {
    return (c.parametro?.reglas ?? []).filter((r) => r.estado);
  }
  condicionesVisibles(r: ReglaCalidad): CondicionRegla[] {
    return (r.condiciones ?? []).filter((c) => c.estado).sort((a, b) => a.orden - b.orden);
  }
  accionesVisibles(r: ReglaCalidad): AccionRegla[] {
    return (r.acciones ?? []).filter((a) => a.estado).sort((a, b) => a.orden - b.orden);
  }
  accionesCriterioVisibles(c: ChecklistSeccion): AccionCriterio[] {
    return (c.criterio?.acciones ?? []).filter((a) => a.estado).sort((a, b) => a.orden - b.orden);
  }
  criterioTieneAccion(c: ChecklistSeccion, codigo: string): boolean {
    return this.accionesCriterioVisibles(c).some((a) => a.tipoAccion?.codigo === codigo);
  }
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
  tipoRespuesta(c: CampoFormato): string {
    if (c.esCalculado) {
      return `Porcentaje calculado: ${c.campoNumerador?.etiqueta || 'numerador'} ÷ ${c.campoDenominador?.etiqueta || 'denominador'} × ${c.multiplicador ?? 100}`;
    }
    const tipo = c.tipoCampo?.codigo;
    return tipo === 'NUMERO'
      ? `Número${c.unidadMedida?.simbolo ? ` en ${c.unidadMedida.simbolo}` : ''}`
      : tipo === 'SI_NO'
        ? 'Selección Sí / No'
        : tipo?.startsWith('SELECCION')
          ? 'Selección de opciones'
          : (c.tipoCampo?.nombre ?? 'Respuesta');
  }
  async publicar(): Promise<void> {
    const v = this.version();
    if (!v || this.readonly() || this.publishing()) return;
    const x = await Swal.fire({
      title: 'Publicar versión',
      text: 'La versión publicada anterior quedará obsoleta y ambas serán de solo lectura. ¿Desea continuar?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, publicar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#c53633',
    });
    if (!x.isConfirmed) return;
    this.publishing.set(true);
    this.api.publicarVersion(v.id).subscribe({
      next: (r) => {
        this.snack.open(r.message || 'Versión publicada.', 'Cerrar', { duration: 3000 });
        this.cargar();
      },
      error: (e) =>
        this.snack.open(e.error?.message ?? 'No fue posible publicar.', 'Cerrar', {
          duration: 5000,
        }),
      complete: () => this.publishing.set(false),
    });
  }
}
