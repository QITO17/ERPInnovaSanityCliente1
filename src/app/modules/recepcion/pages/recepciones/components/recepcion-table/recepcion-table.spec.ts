import { RecepcionTable } from './recepcion-table';

describe('RecepcionTable', () => {
  it('sólo presenta los estados funcionales del nuevo contrato', () => {
    const component = new RecepcionTable();
    expect(component.obtenerEstadoTexto('EN_PROCESO')).toBe('En proceso');
    expect(component.obtenerEstadoTexto('TERMINADA')).toBe('Terminada');
  });
});
