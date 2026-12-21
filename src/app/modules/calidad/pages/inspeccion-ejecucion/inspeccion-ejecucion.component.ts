import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize, forkJoin, of } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import Swal from 'sweetalert2';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import {
  CampoFormato,
  ChecklistSeccion,
  CondicionRegla,
  ElementoChecklist,
  InspeccionCalidad,
  RespuestaChecklist,
  RespuestaInspeccion,
  SeccionFormato,
} from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';
import { SessionService } from '../../../../core/auth/session.service';
import { fechaHoyColombia } from '../../../../shared/fecha';
import { textoEstado } from '../../../../shared/estado';

interface ValorChecklist {
  resultado: 'CUMPLE' | 'NO_CUMPLE';
  observacion: string;
}

@Component({
  selector: 'app-inspeccion-ejecucion',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    AppHeader,
    AppFooter,
  ],
  templateUrl: './inspeccion-ejecucion.component.html',
  styleUrl: './inspeccion-ejecucion.component.scss',
})
export class InspeccionEjecucionComponent implements OnInit {
  readonly textoEstado = textoEstado;
  readonly session = inject(SessionService);
  get puedeEditar(): boolean {
    return this.session.hasPermission('inspecciones.editar');
  }
  get puedeCerrar(): boolean {
    return this.session.hasPermission('inspecciones.cerrar');
  }
  private readonly api = inject(CalidadApiService);
  private readonly route = inject(ActivatedRoute);
  readonly router = inject(Router);
  readonly id = this.route.snapshot.paramMap.get('id')!;
  readonly inspeccion = signal<InspeccionCalidad | null>(null);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly cerrando = signal(false);
  readonly checklistInvalidos = signal<string[]>([]);
  readonly parametrosInvalidos = signal<string[]>([]);
  readonly valores: Record<string, string | number | boolean | null> = {};
  readonly observaciones: Record<string, string> = {};
  readonly checklist: Record<string, ValorChecklist> = {};
  get hoy(): string { return fechaHoyColombia(); }
  readonly editable = computed(() => {
    const i = this.inspeccion();
    return this.puedeEditar && !!i && i.fechaInspeccion === this.hoy && ['BORRADOR', 'EN_PROCESO'].includes(i.estado);
  });
  readonly secciones = computed(() =>
    (this.inspeccion()?.version?.secciones ?? []).filter((s) => s.estado),
  );
  readonly datosGuardados = computed(() => {
    const inspeccion = this.inspeccion();
    if (!inspeccion) return false;
    const camposObligatorios = this.secciones()
      .flatMap((seccion) => this.campos(seccion))
      .filter((campo) => this.esObligatorio(campo));
    const elementos = this.secciones().flatMap((seccion) => this.elementos(seccion));
    return (
      camposObligatorios.every((campo) =>
        inspeccion.respuestas?.some((respuesta) => respuesta.campoFormatoId === campo.id),
      ) &&
      elementos.every((elemento) =>
        inspeccion.respuestasChecklist?.some(
          (respuesta) => respuesta.elementoChecklistId === elemento.id,
        ),
      )
    );
  });
  readonly alertas = computed(() =>
    (this.inspeccion()?.desviaciones ?? []).filter((desviacion) => {
      if (desviacion.estado === 'CERRADA') return false;
      const alertaParametro = desviacion.regla?.acciones?.some(
        (accion) => accion.estado && accion.tipoAccion?.codigo === 'GENERAR_ALERTA',
      );
      const alertaCriterio = desviacion.respuestaChecklist?.criterio?.acciones?.some(
        (accion) => accion.estado && accion.tipoAccion?.codigo === 'GENERAR_ALERTA',
      );
      return alertaParametro || alertaCriterio;
    }),
  );

  ngOnInit(): void {
    this.cargar();
  }

  volver(): void {
    if (this.route.snapshot.queryParamMap.get('origen') === 'produccion') {
      void this.router.navigate(['/produccion/control']);
      return;
    }
    void this.router.navigate(['/calidad/inspecciones']);
  }

  cargar(): void {
    this.cargando.set(true);
    this.api.obtenerInspeccion(this.id).subscribe({
      next: (r) => {
        this.inspeccion.set(r.data);
        this.inicializar(r.data);
      },
      error: () => this.router.navigate(['/calidad/inspecciones']),
      complete: () => this.cargando.set(false),
    });
  }

  private inicializar(inspeccion: InspeccionCalidad): void {
    for (const seccion of inspeccion.version?.secciones ?? []) {
      for (const campo of seccion.campos ?? []) {
        const respuesta = inspeccion.respuestas?.find((item) => item.campoFormatoId === campo.id);
        this.valores[campo.id] = this.valorExistente(campo, respuesta);
        this.observaciones[campo.id] = respuesta?.observacion ?? '';
      }
      for (const grupo of seccion.checklists ?? []) {
        for (const elemento of grupo.elementos ?? []) {
          const respuesta = inspeccion.respuestasChecklist?.find(
            (item) => item.elementoChecklistId === elemento.id,
          );
          this.checklist[elemento.id] = {
            resultado: respuesta?.resultado ?? 'CUMPLE',
            observacion: respuesta?.observacion ?? '',
          };
        }
      }
    }
  }

  private valorExistente(
    campo: CampoFormato,
    respuesta?: RespuestaInspeccion,
  ): string | number | boolean | null {
    if (!respuesta) return campo.tipoCampo?.codigo === 'SI_NO' ? true : null;
    const tipo = campo.tipoCampo?.codigo;
    if (tipo === 'NUMERO') return respuesta.valorNumero ?? null;
    if (tipo === 'SI_NO') return respuesta.valorBooleano ?? null;
    if (tipo === 'FECHA') return respuesta.valorFecha ?? null;
    if (tipo === 'HORA') return respuesta.valorHora ?? null;
    return respuesta.valorTexto ?? null;
  }

  campos(seccion: SeccionFormato): CampoFormato[] {
    return (seccion.campos ?? []).filter((c) => c.estado);
  }
  checklists(seccion: SeccionFormato): ChecklistSeccion[] {
    return (seccion.checklists ?? [])
      .filter((checklist) => checklist.estado && checklist.criterio?.estado !== false)
      .sort((a, b) => a.orden - b.orden);
  }
  elementosChecklist(checklist: ChecklistSeccion): ElementoChecklist[] {
    return (checklist.elementos ?? [])
      .filter((elemento) => elemento.estado)
      .sort((a, b) => a.orden - b.orden);
  }
  elementos(seccion: SeccionFormato): ElementoChecklist[] {
    return this.checklists(seccion).flatMap((checklist) => this.elementosChecklist(checklist));
  }
  respuestaChecklist(id: string): RespuestaChecklist | undefined {
    return this.inspeccion()?.respuestasChecklist?.find((r) => r.elementoChecklistId === id);
  }
  esObligatorio(campo: CampoFormato): boolean {
    return campo.parametro?.esObligatorioDefault ?? campo.esObligatorio;
  }
  bloqueado(campo: CampoFormato): boolean {
    const yaGuardado = !!this.inspeccion()?.respuestas?.find((r) => r.campoFormatoId === campo.id);
    return !this.editable() || (this.seBloqueaAlGuardar(campo) && yaGuardado);
  }
  seBloqueaAlGuardar(campo: CampoFormato): boolean {
    if (campo.esCalculado) return false;
    return campo.parametro?.bloquearAlGuardarDefault ?? campo.bloquearAlGuardar;
  }
  tipoInput(campo: CampoFormato): string {
    const tipo = campo.tipoCampo?.codigo;
    return tipo === 'NUMERO'
      ? 'number'
      : tipo === 'FECHA'
        ? 'date'
        : tipo === 'HORA'
          ? 'time'
          : 'text';
  }
  rango(campo: CampoFormato): string {
    const min = campo.parametro?.valorMinimo ?? campo.valorMinimo;
    const max = campo.parametro?.valorMaximo ?? campo.valorMaximo;
    return min != null || max != null ? `${min ?? '—'} a ${max ?? '—'}` : 'Sin rango configurado';
  }
  unidad(campo: CampoFormato): string {
    return campo.parametro?.unidadMedida?.simbolo ?? campo.unidadMedida?.simbolo ?? '';
  }
  valorCalculado(campo: CampoFormato): number | null {
    if (!campo.esCalculado) return null;
    const valorNumerador = this.valores[campo.campoNumeradorId ?? ''];
    const valorDenominador = this.valores[campo.campoDenominadorId ?? ''];
    if (
      valorNumerador === null ||
      valorNumerador === undefined ||
      valorNumerador === '' ||
      valorDenominador === null ||
      valorDenominador === undefined ||
      valorDenominador === ''
    ) {
      return null;
    }
    const numerador = Number(valorNumerador);
    const denominador = Number(valorDenominador);
    if (!Number.isFinite(numerador) || !Number.isFinite(denominador) || denominador === 0) {
      return null;
    }
    return Number(((numerador / denominador) * Number(campo.multiplicador ?? 100)).toFixed(6));
  }
  marcarTodosCumple(): void {
    for (const valor of Object.values(this.checklist)) valor.resultado = 'CUMPLE';
    this.checklistInvalidos.set([]);
  }
  marcarGrupoCumple(grupo: ChecklistSeccion): void {
    for (const elemento of this.elementosChecklist(grupo)) {
      this.checklist[elemento.id].resultado = 'CUMPLE';
      this.checklist[elemento.id].observacion = '';
    }
    const idsGrupo = new Set(this.elementosChecklist(grupo).map((elemento) => elemento.id));
    this.checklistInvalidos.update((ids) => ids.filter((id) => !idsGrupo.has(id)));
  }
  requiereObservacion(grupo: ChecklistSeccion): boolean {
    if (grupo.criterio?.requiereObservacionIncumplimiento !== undefined) {
      return grupo.criterio.requiereObservacionIncumplimiento;
    }
    return !!grupo.criterio?.acciones?.some(
      (accion) => accion.estado && accion.tipoAccion?.codigo === 'EXIGIR_OBSERVACION',
    );
  }
  observacionObligatoria(elemento: ElementoChecklist): boolean {
    for (const seccion of this.secciones()) {
      const grupo = (seccion.checklists ?? []).find((checklist) =>
        checklist.elementos?.some((item) => item.id === elemento.id),
      );
      if (grupo) {
        return !!grupo.criterio?.acciones?.some(
          (accion) => accion.estado && accion.tipoAccion?.codigo === 'EXIGIR_OBSERVACION',
        );
      }
    }
    return false;
  }
  limpiarErrorChecklist(id: string): void {
    this.checklistInvalidos.update((ids) => ids.filter((item) => item !== id));
  }
  resultadoParametro(campo: CampoFormato): 'CUMPLE' | 'NO_CUMPLE' | null {
    const valor = this.valorEvaluable(campo);
    if (valor === null || valor === undefined || valor === '') return null;
    return this.reglasIncumplidas(campo).length ? 'NO_CUMPLE' : 'CUMPLE';
  }
  mensajeParametro(campo: CampoFormato): string | null {
    return (
      this.reglasIncumplidas(campo)
        .map((regla) => regla.mensajeIncumplimiento)
        .find((mensaje): mensaje is string => !!mensaje) ?? null
    );
  }
  observacionParametroObligatoria(campo: CampoFormato): boolean {
    return this.reglasIncumplidas(campo).some((regla) => {
      if (regla.requiereObservacionIncumplimiento !== undefined) {
        return regla.requiereObservacionIncumplimiento;
      }
      return regla.acciones?.some(
        (accion) => accion.estado && accion.tipoAccion?.codigo === 'EXIGIR_OBSERVACION',
      );
    });
  }
  limpiarErrorParametro(id: string): void {
    this.parametrosInvalidos.update((ids) => ids.filter((item) => item !== id));
  }
  private reglasIncumplidas(campo: CampoFormato) {
    const valor = this.valorEvaluable(campo);
    return (campo.parametro?.reglas ?? []).filter(
      (regla) =>
        regla.estado &&
        regla.resultado === 'NO_CUMPLE' &&
        this.reglaSeActiva(regla.condiciones ?? [], regla.operadorLogico, valor),
    );
  }
  private valorEvaluable(campo: CampoFormato): string | number | boolean | null {
    return campo.esCalculado ? this.valorCalculado(campo) : this.valores[campo.id];
  }
  private reglaSeActiva(
    condiciones: CondicionRegla[],
    operadorLogico: 'AND' | 'OR',
    valor: string | number | boolean | null,
  ): boolean {
    const resultados = condiciones
      .filter((condicion) => condicion.estado)
      .map((condicion) => this.evaluarCondicion(condicion, valor));
    if (!resultados.length) return false;
    return operadorLogico === 'OR' ? resultados.some(Boolean) : resultados.every(Boolean);
  }
  private evaluarCondicion(
    condicion: CondicionRegla,
    valor: string | number | boolean | null,
  ): boolean {
    const actual = this.comparable(valor);
    const primero = this.comparable(condicion.valor1 ?? null);
    const segundo = this.comparable(condicion.valor2 ?? null);
    const lista = Array.isArray(condicion.valorJson)
      ? condicion.valorJson.map(String)
      : String(condicion.valor1 ?? '')
          .split(',')
          .map((item) => item.trim());

    switch (condicion.operador) {
      case 'IGUAL':
        return actual === primero;
      case 'DIFERENTE':
        return actual !== primero;
      case 'MAYOR_QUE':
        return Number(actual) > Number(primero);
      case 'MAYOR_IGUAL':
        return Number(actual) >= Number(primero);
      case 'MENOR_QUE':
        return Number(actual) < Number(primero);
      case 'MENOR_IGUAL':
        return Number(actual) <= Number(primero);
      case 'ENTRE':
        return Number(actual) >= Number(primero) && Number(actual) <= Number(segundo);
      case 'FUERA_DE_RANGO':
        return Number(actual) < Number(primero) || Number(actual) > Number(segundo);
      case 'EN_LISTA':
        return lista.includes(String(valor));
      case 'NO_EN_LISTA':
        return !lista.includes(String(valor));
      case 'VACIO':
        return valor === null || valor === undefined || valor === '';
      case 'NO_VACIO':
        return valor !== null && valor !== undefined && valor !== '';
    }
  }
  private comparable(valor: string | number | boolean | null): string | number | boolean {
    if (typeof valor === 'boolean' || typeof valor === 'number') return valor;
    if (valor === 'true' || valor === 'false') return valor === 'true';
    const numero = Number(valor);
    return valor !== '' && Number.isFinite(numero) ? numero : String(valor ?? '');
  }
  private validarFormulario(): boolean {
    const camposFaltantes = this.secciones()
      .flatMap((seccion) => this.campos(seccion))
      .filter((campo) => {
        if (!this.esObligatorio(campo) || this.bloqueado(campo)) return false;
        const valor = this.valorEvaluable(campo);
        return (
          valor === null || valor === undefined || (typeof valor === 'string' && !valor.trim())
        );
      });
    const checklistFaltantes = this.secciones()
      .flatMap((seccion) => this.elementos(seccion))
      .filter(
        (elemento) =>
          this.checklist[elemento.id]?.resultado === 'NO_CUMPLE' &&
          this.observacionObligatoria(elemento) &&
          !this.checklist[elemento.id]?.observacion?.trim(),
      );
    const observacionesParametroFaltantes = this.secciones()
      .flatMap((seccion) => this.campos(seccion))
      .filter(
        (campo) =>
          !this.bloqueado(campo) &&
          this.observacionParametroObligatoria(campo) &&
          !this.observaciones[campo.id]?.trim(),
      );
    this.checklistInvalidos.set(checklistFaltantes.map((elemento) => elemento.id));
    this.parametrosInvalidos.set(observacionesParametroFaltantes.map((campo) => campo.id));
    if (
      !camposFaltantes.length &&
      !checklistFaltantes.length &&
      !observacionesParametroFaltantes.length
    )
      return true;
    const pendientes = [
      ...camposFaltantes.map((campo) => campo.etiqueta),
      ...checklistFaltantes.map((elemento) => `Observación de “${elemento.nombreSnapshot}”`),
      ...observacionesParametroFaltantes.map((campo) => `Observación de “${campo.etiqueta}”`),
    ];
    void Swal.fire({
      title: 'Faltan datos obligatorios',
      text: `Completa: ${pendientes.join(', ')}.`,
      icon: 'warning',
      confirmButtonText: 'Entendido',
    });
    return false;
  }

  guardar(): void {
    const inspeccion = this.inspeccion();
    if (!inspeccion || !this.editable() || this.guardando() || !this.validarFormulario()) return;
    const respuestas = this.secciones()
      .flatMap((s) => this.campos(s))
      .filter((c) => !this.bloqueado(c))
      .map((c) => {
        const tipo = c.tipoCampo?.codigo;
        const base: Record<string, unknown> = {
          campoFormatoId: c.id,
          observacion: this.observaciones[c.id] || null,
        };
        if (c.esCalculado) return base;
        if (tipo === 'NUMERO') base['valorNumero'] = this.valores[c.id];
        else if (tipo === 'SI_NO') base['valorBooleano'] = this.valores[c.id];
        else if (tipo === 'FECHA') base['valorFecha'] = this.valores[c.id];
        else if (tipo === 'HORA') base['valorHora'] = this.valores[c.id];
        else base['valorTexto'] = this.valores[c.id];
        return base;
      });
    const checklist = Object.entries(this.checklist).map(([elementoChecklistId, valor]) => ({
      elementoChecklistId,
      resultado: valor.resultado,
      observacion: valor.observacion || null,
    }));
    this.guardando.set(true);
    forkJoin([
      respuestas.length ? this.api.guardarRespuestas(this.id, respuestas) : of(null),
      checklist.length ? this.api.guardarChecklist(this.id, checklist) : of(null),
    ])
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: () => {
          this.cargar();
          void Swal.fire({
            title: 'Inspección guardada',
            text: 'La información quedó registrada correctamente. Ya puedes cerrar la inspección si no existen acciones pendientes.',
            icon: 'success',
            confirmButtonText: 'Aceptar',
          });
        },
        error: (e: { error?: { message?: string } }) =>
          void Swal.fire({
            title: 'No se pudo guardar',
            text: e.error?.message ?? 'Revisa la información e inténtalo nuevamente.',
            icon: 'error',
            confirmButtonText: 'Aceptar',
          }),
      });
  }

  cerrar(): void {
    if (!this.puedeCerrar || this.cerrando() || this.guardando()) return;
    if (!this.inspeccion() || this.inspeccion()!.estado === 'CERRADA') return;
    if (!this.datosGuardados()) {
      void Swal.fire({
        title: 'Primero guarda la inspección',
        text: 'Debes guardar todos los elementos del checklist y los campos obligatorios antes de cerrarla.',
        icon: 'info',
        confirmButtonText: 'Entendido',
      });
      return;
    }
    void Swal.fire({
      title: '¿Cerrar la inspección?',
      text: 'Confirma que toda la información ya fue revisada y guardada.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, cerrar',
      cancelButtonText: 'Cancelar',
    }).then((resultado) => {
      if (!resultado.isConfirmed) return;
      this.cerrando.set(true);
      this.api
        .cerrarInspeccion(this.id)
        .pipe(finalize(() => this.cerrando.set(false)))
        .subscribe({
          next: (r) => {
            this.cargar();
            void Swal.fire({
              title: 'Inspección cerrada',
              text: r.message,
              icon: 'success',
              confirmButtonText: 'Aceptar',
            });
          },
          error: (e: { error?: { message?: string } }) => {
            this.cargar();
            void Swal.fire({
              title: 'La inspección no se puede cerrar',
              text:
                e.error?.message ??
                'Guarda todos los datos obligatorios y atiende las acciones pendientes.',
              icon: 'warning',
              confirmButtonText: 'Entendido',
            });
          },
        });
    });
  }
}
