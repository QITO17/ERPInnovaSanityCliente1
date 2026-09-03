import { RecepcionTable } from './recepcion-table';

describe('RecepcionTable', () => {
  it('muestra Sin clasificar para recepciones históricas', () => {
    const component = new RecepcionTable();
    expect(component.obtenerTipoTexto({
      id: '1',
      numero: '' as unknown as string,
      tipoRecepcion: null as unknown as import('../../../../models/recepcion.model').TipoRecepcion,
      fechaRecepcion: '2026-08-31',
      proveedorId: '2',
      bodegaId: '3',
      estado: 'EN_PROCESO',
      detalles: [],
      createdAt: '2026-08-31T08:00:00.000Z',
      updatedAt: '2026-08-31T08:00:00.000Z',
    })).toBe('Sin clasificar');
  });

  it('solo usa los estados funcionales nuevos para texto', () => {
    const component = new RecepcionTable();
    expect(component.obtenerEstadoTexto('EN_PROCESO')).toBe('En proceso');
    expect(component.obtenerEstadoTexto('TERMINADA')).toBe('Terminada');
  });
});
