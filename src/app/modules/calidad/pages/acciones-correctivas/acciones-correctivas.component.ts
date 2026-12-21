import { MaestroEncabezado } from '../../../maestros/shared/maestro-encabezado';
import { describirCondicion } from '../../utils/condiciones';
import { tonoEstado, textoEstado } from '../../../../shared/estado';
import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { forkJoin, Observable, of, switchMap } from 'rxjs';
import Swal from 'sweetalert2';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import {
  AccionCorrectiva,
  EvidenciaAccion,
  InspeccionCalidad,
  SeguimientoAccion,
  UsuarioResumen,
} from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';

interface FormularioTarea {
  usuarioAsignadoId: string;
  fechaLimite: string;
  descripcion: string;
  documentacion: string;
}

@Component({
  selector: 'app-acciones-correctivas',
  standalone: true,
  imports: [MaestroEncabezado,
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatExpansionModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    MatTooltipModule,
    AppHeader,
    AppFooter,
  ],
  templateUrl: './acciones-correctivas.component.html',
  styleUrl: './acciones-correctivas.component.scss',
})
export class AccionesCorrectivasComponent implements OnInit {
  readonly tonoEstado = tonoEstado;
  readonly textoEstado = textoEstado;
  private readonly api = inject(CalidadApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly snack = inject(MatSnackBar);
  readonly mostrandoTareasPendientes =
    this.route.snapshot.queryParamMap.get('tareas') === 'pendientes';
  readonly acciones = signal<AccionCorrectiva[]>([]);
  readonly usuarios = signal<UsuarioResumen[]>([]);
  readonly historial = computed(() =>
    this.acciones()
      .filter((accion) => accion.estado === 'CERRADA')
      .sort((a, b) =>
        (b.fechaCierre ?? b.fechaAsignacion ?? '').localeCompare(
          a.fechaCierre ?? a.fechaAsignacion ?? '',
        ),
      ),
  );
  readonly inspecciones = computed(() => {
    const agrupadas = new Map<
      string,
      { inspeccion: InspeccionCalidad; acciones: AccionCorrectiva[] }
    >();
    for (const accion of this.acciones()) {
      if (accion.estado === 'CERRADA') continue;
      const inspeccion = accion.desviacion?.inspeccion;
      if (!inspeccion) continue;
      const grupo = agrupadas.get(inspeccion.id) ?? { inspeccion, acciones: [] };
      grupo.acciones.push(accion);
      agrupadas.set(inspeccion.id, grupo);
    }
    return [...agrupadas.values()].sort((a, b) =>
      b.inspeccion.fechaInicio.localeCompare(a.inspeccion.fechaInicio),
    );
  });
  readonly cargando = signal(true);
  readonly comentarios: Record<string, string> = {};
  readonly mediciones: Record<string, number | null> = {};
  readonly archivos: Record<string, File | null> = {};
  readonly valoresCampos: Record<string, string> = {};
  readonly asignarTarea: Record<string, boolean> = {};
  readonly formulariosTarea: Record<string, FormularioTarea> = {};
  readonly archivosTarea: Record<string, File | null> = {};
  readonly cerrando = signal<string | null>(null);
  readonly guardandoTarea = signal<string | null>(null);
  readonly accionSeleccionada = signal<AccionCorrectiva | null>(null);

  ngOnInit(): void {
    this.cargar();
  }
  cargar(): void {
    this.cargando.set(true);
    forkJoin({
      acciones: this.api.listarAcciones(false, this.mostrandoTareasPendientes),
      usuarios: this.api.usuariosActivosTareas(),
    }).subscribe({
      next: ({ acciones: respuestaAcciones, usuarios }) => {
        const acciones = respuestaAcciones.data.filter(
          (accion) => accion.tipoAccion?.codigo === 'SOLICITAR_ACCION_CORRECTIVA',
        );
        for (const accion of acciones) {
          for (const campo of accion.camposAdicionales ?? []) {
            this.valoresCampos[campo.id] = campo.valorTexto ?? '';
          }
          this.asignarTarea[accion.id] = !!accion.tarea;
          this.formulariosTarea[accion.id] = {
            usuarioAsignadoId: accion.tarea?.usuarioAsignadoId ?? '',
            fechaLimite: accion.tarea?.fechaLimite ?? '',
            descripcion: accion.tarea?.descripcion ?? '',
            documentacion: accion.tarea?.documentacion ?? '',
          };
        }
        this.acciones.set(acciones);
        this.usuarios.set(usuarios.data);
      },
      error: () => {
        this.cargando.set(false);
        this.snack.open('No fue posible cargar las acciones correctivas.', 'Cerrar', {
          duration: 4000,
        });
      },
      complete: () => this.cargando.set(false),
    });
  }
  nombreOrigen(accion: AccionCorrectiva): string {
    return (
      accion.desviacion?.respuesta?.campo?.parametro?.nombre ||
      accion.desviacion?.respuesta?.campo?.etiqueta ||
      accion.desviacion?.respuestaChecklist?.seleccion?.nombreSnapshot ||
      'Elemento inspeccionado'
    );
  }
  valorOriginal(accion: AccionCorrectiva): string {
    const respuesta = accion.desviacion?.respuesta;
    if (respuesta) {
      const valor =
        respuesta.valorNumero ??
        respuesta.valorBooleano ??
        respuesta.valorFecha ??
        respuesta.valorHora ??
        respuesta.valorTexto;
      return valor === true ? 'Sí' : valor === false ? 'No' : String(valor ?? 'Sin valor');
    }
    return accion.desviacion?.respuestaChecklist?.resultado ?? 'Sin valor';
  }
  unidad(accion: AccionCorrectiva): string {
    const campo = accion.desviacion?.respuesta?.campo;
    return campo?.unidadMedida?.simbolo || campo?.parametro?.unidadMedida?.simbolo || '';
  }
  esperado(accion: AccionCorrectiva): string {
    const condicion = accion.desviacion?.regla?.condiciones?.find((c) => c.estado);
    if (!condicion)
      return accion.desviacion?.respuestaChecklist?.criterio?.resultadoEsperado ?? 'Según criterio';
    return `${describirCondicion(condicion)} ${this.unidad(accion)}`.trim();
  }
  tieneObservacion(accion: AccionCorrectiva): boolean {
    return !!accion.seguimientos?.some(
      (s) => s.tipoRegistro === 'OBSERVACION' && s.descripcion?.trim(),
    );
  }
  tieneMedicion(accion: AccionCorrectiva): boolean {
    return !!accion.seguimientos?.some(
      (s) => s.tipoRegistro === 'NUEVA_MEDICION' && s.resultadoCumple === true,
    );
  }
  seguimientosDe(
    accion: AccionCorrectiva,
    tipo: SeguimientoAccion['tipoRegistro'],
  ): SeguimientoAccion[] {
    return accion.seguimientos?.filter((seguimiento) => seguimiento.tipoRegistro === tipo) ?? [];
  }
  camposDe(accion: AccionCorrectiva) {
    return [...(accion.camposAdicionales ?? [])].sort((a, b) => a.orden - b.orden);
  }
  camposObligatoriosOk(accion: AccionCorrectiva): boolean {
    return this.camposDe(accion).every(
      (campo) =>
        !campo.obligatorio || !!(this.valoresCampos[campo.id] ?? campo.valorTexto ?? '').trim(),
    );
  }
  private condicionCumple(
    operador: string,
    valor: number,
    valor1: unknown,
    valor2: unknown,
  ): boolean {
    const primero = Number(valor1);
    const segundo = Number(valor2);
    if (operador === 'IGUAL') return valor === primero;
    if (operador === 'DIFERENTE') return valor !== primero;
    if (operador === 'MAYOR_QUE') return valor > primero;
    if (operador === 'MAYOR_IGUAL') return valor >= primero;
    if (operador === 'MENOR_QUE') return valor < primero;
    if (operador === 'MENOR_IGUAL') return valor <= primero;
    if (operador === 'ENTRE') return valor >= primero && valor <= segundo;
    if (operador === 'FUERA_DE_RANGO') return valor < primero || valor > segundo;
    return false;
  }
  resultadoMedicion(accion: AccionCorrectiva): boolean | null {
    const valor = this.mediciones[accion.id];
    const regla = accion.desviacion?.regla;
    const condiciones = regla?.condiciones?.filter((c) => c.estado) ?? [];
    if (valor == null || !regla || !condiciones.length) return null;
    const resultados = condiciones.map((c) =>
      this.condicionCumple(c.operador, Number(valor), c.valor1, c.valor2),
    );
    const activa =
      regla.operadorLogico === 'OR' ? resultados.some(Boolean) : resultados.every(Boolean);
    return regla.resultado === 'NO_CUMPLE' ? !activa : activa;
  }
  formularioTarea(accion: AccionCorrectiva): FormularioTarea {
    return (this.formulariosTarea[accion.id] ??= {
      usuarioAsignadoId: accion.tarea?.usuarioAsignadoId ?? '',
      fechaLimite: accion.tarea?.fechaLimite ?? '',
      descripcion: accion.tarea?.descripcion ?? '',
      documentacion: accion.tarea?.documentacion ?? '',
    });
  }
  tareaAsignable(accion: AccionCorrectiva): boolean {
    const formulario = this.formularioTarea(accion);
    return !!(
      formulario.usuarioAsignadoId &&
      formulario.fechaLimite &&
      formulario.descripcion.trim()
    );
  }
  tareaLista(accion: AccionCorrectiva): boolean {
    return !this.asignarTarea[accion.id] || accion.tarea?.estado === 'COMPLETADA';
  }
  guardarDocumentacionTarea(accion: AccionCorrectiva): void {
    if (!this.tareaAsignable(accion)) {
      this.snack.open('Selecciona responsable, fecha límite y describe la tarea.', 'Entendido', {
        duration: 4500,
      });
      return;
    }
    const formulario = this.formularioTarea(accion);
    this.guardandoTarea.set(accion.id);
    this.api
      .guardarTareaAccion(accion.id, {
        usuarioAsignadoId: formulario.usuarioAsignadoId,
        fechaLimite: formulario.fechaLimite,
        descripcion: formulario.descripcion.trim(),
        documentacion: formulario.documentacion.trim() || null,
      })
      .subscribe({
        next: (respuesta) => {
          this.acciones.update((acciones) =>
            acciones.map((actual) =>
              actual.id === accion.id ? { ...actual, tarea: respuesta.data } : actual,
            ),
          );
          this.snack.open(respuesta.message, 'Cerrar', { duration: 3000 });
        },
        error: (error: { error?: { message?: string } }) => {
          this.guardandoTarea.set(null);
          this.error(error);
        },
        complete: () => this.guardandoTarea.set(null),
      });
  }
  cargarEvidenciaTarea(accion: AccionCorrectiva, evento: Event): void {
    if (!accion.tarea || this.guardandoTarea()) return;
    this.seleccionarEvidenciaTarea(accion.id, evento);
    (evento.target as HTMLInputElement).value = '';
    this.adjuntarEvidenciaTarea(accion);
  }

  seleccionarEvidenciaTarea(id: string, evento: Event): void {
    this.archivosTarea[id] = (evento.target as HTMLInputElement).files?.[0] ?? null;
  }
  adjuntarEvidenciaTarea(accion: AccionCorrectiva): void {
    const tarea = accion.tarea;
    const archivo = this.archivosTarea[accion.id];
    if (!tarea || !archivo) return;
    this.guardandoTarea.set(accion.id);
    this.api.subirEvidencia(accion.id, archivo, 'Evidencia de tarea', tarea.id).subscribe({
      next: (respuesta) => {
        this.archivosTarea[accion.id] = null;
        this.acciones.update((acciones) =>
          acciones.map((actual) =>
            actual.id === accion.id && actual.tarea
              ? {
                  ...actual,
                  evidencias: [...(actual.evidencias ?? []), respuesta.data],
                  tarea: {
                    ...actual.tarea,
                    evidencias: [...(actual.tarea.evidencias ?? []), respuesta.data],
                  },
                }
              : actual,
          ),
        );
        void Swal.fire({
          title: 'Evidencia adjunta',
          text: 'El archivo quedó asociado claramente a la tarea.',
          icon: 'success',
          confirmButtonText: 'Aceptar',
        });
      },
      error: (error: { error?: { message?: string } }) => {
        this.guardandoTarea.set(null);
        this.error(error);
      },
      complete: () => this.guardandoTarea.set(null),
    });
  }
  completarTarea(accion: AccionCorrectiva): void {
    this.guardandoTarea.set(accion.id);
    this.api.completarTareaAccion(accion.id).subscribe({
      next: (respuesta) => {
        this.acciones.update((acciones) =>
          acciones.map((actual) =>
            actual.id === accion.id ? { ...actual, tarea: respuesta.data } : actual,
          ),
        );
        void Swal.fire({
          title: 'Tarea completada',
          text: 'La documentación y la evidencia quedaron listas para enviar a aprobación.',
          icon: 'success',
          confirmButtonText: 'Aceptar',
        });
      },
      error: (error: { error?: { message?: string } }) => {
        this.guardandoTarea.set(null);
        this.error(error);
      },
      complete: () => this.guardandoTarea.set(null),
    });
  }
  puedeEnviar(accion: AccionCorrectiva): boolean {
    const observacionOk =
      !accion.requisitos?.requiereObservacion ||
      this.tieneObservacion(accion) ||
      !!this.comentarios[accion.id]?.trim();
    const medicionOk =
      !accion.requisitos?.requiereNuevaMedicion ||
      this.tieneMedicion(accion) ||
      this.resultadoMedicion(accion) === true;
    const evidenciaOk = !accion.requisitos?.requiereEvidencia || !!accion.evidencias?.length;
    return (
      observacionOk &&
      medicionOk &&
      evidenciaOk &&
      this.camposObligatoriosOk(accion) &&
      this.tareaLista(accion)
    );
  }
  readonly subiendoEvidencia = signal(new Set<string>());

  adjuntarEvidencia(id: string, evento: Event): void {
    this.seleccionar(id, evento);
    (evento.target as HTMLInputElement).value = '';
    this.evidencia(id);
  }

  seleccionar(id: string, evento: Event): void {
    this.archivos[id] = (evento.target as HTMLInputElement).files?.[0] ?? null;
  }
  evidencia(id: string): void {
    const archivo = this.archivos[id];
    if (!archivo || this.subiendoEvidencia().has(id)) return;
    this.subiendoEvidencia.update(ids => new Set([...ids, id]));
    const terminar = () => this.subiendoEvidencia.update(ids => new Set([...ids].filter(valor => valor !== id)));
    this.api.subirEvidencia(id, archivo).subscribe({
      next: (r) => {
        terminar();
        this.archivos[id] = null;
        this.acciones.update((acciones) =>
          acciones.map((accion) =>
            accion.id === id
              ? { ...accion, evidencias: [...(accion.evidencias ?? []), r.data] }
              : accion,
          ),
        );
        Swal.fire({
          title: 'Archivo OK',
          text: 'La evidencia quedó adjunta correctamente.',
          icon: 'success',
          confirmButtonText: 'Aceptar',
        });
      },
      error: (e) => { terminar(); this.error(e); },
    });
  }
  enviarAprobacion(accion: AccionCorrectiva): void {
    if (!this.tareaLista(accion)) {
      this.snack.open(
        'La tarea debe estar documentada, tener evidencia y quedar completada antes de enviar.',
        'Entendido',
        { duration: 5000 },
      );
      return;
    }
    if (!this.puedeEnviar(accion)) {
      this.snack.open(
        'Completa los campos obligatorios y adjunta la evidencia requerida.',
        'Entendido',
        { duration: 4500 },
      );
      return;
    }
    this.cerrando.set(accion.id);
    const iniciar$: Observable<unknown> =
      accion.estado === 'PENDIENTE' ? this.api.iniciarAccion(accion.id) : of(null);
    iniciar$
      .pipe(
        switchMap(() => {
          const solicitudes: Observable<unknown>[] = [];
          const comentario = this.comentarios[accion.id]?.trim();
          if (comentario)
            solicitudes.push(
              this.api.agregarSeguimiento(accion.id, {
                tipoRegistro: 'OBSERVACION',
                descripcion: comentario,
              }),
            );
          const medicion = this.mediciones[accion.id];
          if (medicion != null)
            solicitudes.push(
              this.api.agregarSeguimiento(accion.id, {
                tipoRegistro: 'NUEVA_MEDICION',
                valorNumero: medicion,
              }),
            );
          const campos = this.camposDe(accion);
          if (campos.length) {
            solicitudes.push(
              this.api.guardarCamposAdicionalesAccion(
                accion.id,
                campos.map((campo) => ({
                  id: campo.id,
                  valorTexto: this.valoresCampos[campo.id]?.trim() || null,
                })),
              ),
            );
          }
          return solicitudes.length ? forkJoin(solicitudes) : of(null);
        }),
        switchMap(() => this.api.enviarAccionAprobacion(accion.id)),
      )
      .subscribe({
        next: () =>
          Swal.fire({
            title: 'Acción enviada a aprobación',
            text: 'El tratamiento quedó guardado. Un usuario autorizado debe revisarlo y realizar el cierre definitivo.',
            icon: 'success',
            confirmButtonText: 'Aceptar',
          }).then(() => this.cargar()),
        error: (e: { error?: { message?: string } }) => {
          this.cerrando.set(null);
          this.error(e);
        },
        complete: () => this.cerrando.set(null),
      });
  }
  aprobarYCerrar(accion: AccionCorrectiva): void {
    if (!accion.puedeCerrar) {
      void Swal.fire({
        title: 'No tienes permiso para cerrar',
        text: 'Un administrador debe agregarte en Calidad > Configuración > Aprobadores.',
        icon: 'warning',
        confirmButtonText: 'Entendido',
      });
      return;
    }
    void Swal.fire({
      title: 'Aprobar y cerrar acción',
      text: 'Confirma que revisaste el tratamiento, la medición y las evidencias.',
      input: 'textarea',
      inputLabel: 'Observación de aprobación (opcional)',
      inputPlaceholder: 'Escribe una observación si es necesario',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Aprobar y cerrar',
      cancelButtonText: 'Cancelar',
    }).then((resultado) => {
      if (!resultado.isConfirmed) return;
      this.cerrando.set(accion.id);
      this.api.cerrarAccion(accion.id, String(resultado.value ?? '').trim()).subscribe({
        next: () =>
          void Swal.fire({
            title: 'Acción aprobada y cerrada',
            text: 'La validación quedó registrada correctamente.',
            icon: 'success',
            confirmButtonText: 'Aceptar',
          }).then(() => this.cargar()),
        error: (e: { error?: { message?: string } }) => {
          this.cerrando.set(null);
          this.error(e);
        },
        complete: () => this.cerrando.set(null),
      });
    });
  }
  descargar(evidencia: EvidenciaAccion): void {
    this.api.descargarEvidencia(evidencia.urlArchivo).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = evidencia.nombreArchivo;
        enlace.click();
        URL.revokeObjectURL(url);
      },
      error: (error) => this.error(error),
    });
  }
  private error(error: { error?: { message?: string } }): void {
    this.snack.open(error.error?.message ?? 'No fue posible completar la operación.', 'Cerrar', {
      duration: 5000,
    });
  }
}
