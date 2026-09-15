export interface ResumenCalidad {
  programadas: number;
  ejecutadas: number;
  pendientes: number;
  cumplimiento_porcentaje: number;
  acciones_abiertas: number;
  pendientes_aprobacion: number;
  tareas_pendientes_total: number;
  tareas_pendientes: TareaPendienteHome[];
  tareas_visibilidad_global: boolean;
}

export interface TareaPendienteHome {
  id: string;
  accionCorrectivaId: string;
  descripcion: string;
  fechaLimite: string;
  estado: 'PENDIENTE';
  vencida: boolean;
  proximaVencer: boolean;
  usuarioAsignado?: {
    id: string;
    nombre: string;
    correo: string;
  };
}
