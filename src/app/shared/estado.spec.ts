import { textoEstado, tonoEstado } from './estado';

describe('Estados del sistema', () => {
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
