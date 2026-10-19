import { RegistroReporte } from '../shared/datos-reporte.component';

export interface FiltrosCalidad {
  fechaInicio: string;
  fechaFin: string;
  tipoId: string;
  formatoId: string;
  estado: string;
  lugarId: string;
  productoId: string;
  ordenId: string;
  soloDesviaciones: boolean;
  soloAcciones: boolean;
  estadoAccion: string;
}

export interface OpcionCalidad {
  id: string;
  etiqueta: string;
  tipoId?: string;
}

export interface CatalogosCalidad {
  tipos: OpcionCalidad[];
  formatos: OpcionCalidad[];
  lugares: OpcionCalidad[];
  productos: OpcionCalidad[];
  ordenes: OpcionCalidad[];
  estados: string[];
  estadosAccion: string[];
}

export interface AccionReporte extends RegistroReporte {
  id: string;
  origen: RegistroReporte;
  campos: RegistroReporte[];
  seguimientos: RegistroReporte[];
  evidencias: RegistroReporte[];
  tareas: RegistroReporte[];
}

export interface InspeccionReporte {
  id: string;
  contexto: RegistroReporte;
  cantidadDesviaciones: number;
  cantidadAcciones: number;
  respuestas: RegistroReporte[];
  desviaciones: RegistroReporte[];
  acciones: AccionReporte[];
}

export interface ResultadoCalidad {
  criterios: RegistroReporte;
  resumen: Record<string, number>;
  reglaConformes: string;
  alcanceAcciones: string;
  inspecciones: InspeccionReporte[];
  pagina: number;
  limite: number;
  total: number;
}
