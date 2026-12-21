export function tonoEstado(
  valor: boolean | string | null | undefined,
): 'success' | 'warning' | 'danger' {
  const estado = String(valor ?? '').toLocaleUpperCase('es');
  if (
    valor === true ||
    [
      'ACTIVO',
      'PUBLICADO',
      'CERRADA',
      'CERRADO',
      'CUMPLE',
      'TERMINADA',
      'FINALIZADA',
      'FINALIZADO',
      'COMPLETADA',
      'COMPLETADO',
      'APROBADA',
      'APROBADO',
      'APLICADO',
      'DISPONIBLE',
      'NORMAL',
      'OK',
      'LISTA_PRODUCCION',
      'CONFIRMADO',
      'ATENDIDA',
    ].includes(estado)
  )
    return 'success';
  if (
    valor === false ||
    [
      'INACTIVO',
      'OBSOLETO',
      'NO_CUMPLE',
      'RECHAZADA',
      'RECHAZADO',
      'CANCELADA',
      'CANCELADO',
      'AGOTADO',
      'CRITICO',
      'CRITICA',
      'BLOQUEADO',
      'CONGELADO',
      'VENCIDA',
      'VENCIDO',
    ].includes(estado)
  )
    return 'danger';
  return 'warning';
}

export function textoEstado(valor: boolean | string): string {
  if (typeof valor === 'boolean') return valor ? 'Activo' : 'Inactivo';
  const etiquetas: Record<string, string> = {
    PENDIENTE_ACCION: 'Pendiente de acción',
    CERRADA_INCOMPLETA: 'Cerrada incompleta',
    PENDIENTE_APROBACION: 'Pendiente de aprobación',
    EN_PRODUCCION: 'En producción',
    LISTA_PRODUCCION: 'Lista para producción',
    NO_CUMPLE: 'No cumple',
    CRITICO: 'Crítico',
    CRITICA: 'Crítica',
  };
  if (etiquetas[valor]) return etiquetas[valor];
  const texto = valor.replaceAll('_', ' ').toLocaleLowerCase('es');
  return texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1);
}
