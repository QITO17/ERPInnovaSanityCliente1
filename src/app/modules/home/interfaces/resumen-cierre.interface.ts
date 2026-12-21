export interface ResumenCierre {
  total: number;
  puedeCerrar: boolean;
  inspecciones: {
    id: string;
    estado: string;
    fecha: string;
    formato?: { id: string; codigo: string; nombre: string };
    responsables: { id: string; nombre: string }[];
    datosPendientes: number;
    desviacionesAbiertas: number;
    accionesAbiertas: number;
    listaParaCerrar: boolean;
  }[];
}
