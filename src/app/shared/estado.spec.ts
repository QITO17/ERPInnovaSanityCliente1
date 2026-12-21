import { textoEstado, tonoEstado } from './estado';
import { fechaHoyColombia } from './fecha';

describe('Estados del sistema', () => {
  it('mantiene el día de Colombia después de medianoche UTC y cambia a medianoche local', () => {
    expect(fechaHoyColombia(new Date('2026-12-21T04:59:59Z'))).toBe('2026-12-20');
    expect(fechaHoyColombia(new Date('2026-12-21T05:00:00Z'))).toBe('2026-12-21');
  });
  it('distingue favorables, pendientes y fallos con una paleta semántica', () => {
    expect(tonoEstado('FINALIZADA')).toBe('success');
    expect(tonoEstado('PENDIENTE_APROBACION')).toBe('warning');
    expect(tonoEstado('NO_CUMPLE')).toBe('danger');
    expect(tonoEstado('CONGELADO')).toBe('danger');
    expect(tonoEstado(false)).toBe('danger');
    expect(tonoEstado(true)).toBe('success');
    expect(tonoEstado('NUEVO_ESTADO')).toBe('warning');
  });
  it('evita identificadores concatenados en las etiquetas', () => {
    expect(textoEstado('PENDIENTE_APROBACION')).toBe('Pendiente de aprobación');
    expect(textoEstado(false)).toBe('Inactivo');
  });
});
