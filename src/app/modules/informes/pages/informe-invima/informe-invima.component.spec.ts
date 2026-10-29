import '@angular/compiler';
import { FormBuilder } from '@angular/forms';
import { HttpHeaders, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { of, throwError } from 'rxjs';
import { InformeInvimaComponent } from './informe-invima.component';
import { InformesService } from '../../services/informes.service';

describe('InformeInvimaComponent', () => {
  let component: InformeInvimaComponent;
  let api: {
    buscarLotes: ReturnType<typeof vi.fn>;
    consultarLote: ReturnType<typeof vi.fn>;
    descargarPdf: ReturnType<typeof vi.fn>;
    consultarMateriaPrima: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    api = {
      buscarLotes: vi.fn(() => of({ data: { filas: [], total: 0, pagina: 1, limite: 10 } })),
      consultarLote: vi.fn(() => of({ data: {} })),
      descargarPdf: vi.fn(() => of(new HttpResponse({ body: new Blob(['pdf']) }))),
      consultarMateriaPrima: vi.fn(() => of({ data: {} })),
    };
    TestBed.configureTestingModule({ providers: [FormBuilder, { provide: InformesService, useValue: api }] });
    component = TestBed.runInInjectionContext(() => new InformeInvimaComponent());
  });

  it('carga lotes al iniciar y envía el rango de fechas', () => {
    component.ngOnInit();
    expect(api.buscarLotes).toHaveBeenCalledWith(expect.objectContaining({
      fechaDesde: expect.any(String), fechaHasta: expect.any(String), pagina: 1, limite: 10,
    }));
  });

  it('aplica búsqueda y paginación con los filtros capturados', () => {
    component.filtros.patchValue({ fechaDesde: '2026-09-01', fechaHasta: '2026-09-30', lote: 'PT-8' });
    component.buscar(3, 25);
    expect(api.buscarLotes).toHaveBeenCalledWith(expect.objectContaining({ lote: 'PT-8', pagina: 3, limite: 25 }));
  });

  it('consulta y deduplica sugerencias mientras se escribe un lote', () => {
    vi.useFakeTimers();
    api.buscarLotes.mockReturnValue(of({ data: {
      filas: [{ lote: 'LOT-100' }, { lote: 'LOT-100' }, { lote: 'LOT-101' }], total: 3,
    } }));
    component.ngOnInit();
    api.buscarLotes.mockClear();
    component.filtros.controls.lote.setValue('LOT');
    vi.advanceTimersByTime(301);
    expect(api.buscarLotes).toHaveBeenCalledWith(expect.objectContaining({ lote: 'LOT', pagina: 1, limite: 10 }));
    expect(component.sugerenciasLote()).toEqual(['LOT-100', 'LOT-101']);
    vi.useRealTimers();
  });

  it('rechaza un rango de fechas invertido sin consultar el backend', () => {
    component.filtros.patchValue({ fechaDesde: '2026-10-18', fechaHasta: '2026-10-01' });
    component.buscar();
    expect(api.buscarLotes).not.toHaveBeenCalled();
    expect(component.error()).toContain('fecha inicial');
  });

  it('selecciona el lote y consulta toda su trazabilidad', () => {
    const detalle = { materiasPrimas: [{ lote: 'MP-1' }], calidad: { resultado: 'CONFORME' } };
    api.consultarLote.mockReturnValue(of({ data: detalle }));
    component.seleccionar({ lote: 'PT-1', productoId: 'p-1', ordenProduccionId: 'o-1' });
    expect(api.consultarLote).toHaveBeenCalledWith('PT-1', 'p-1', 'o-1');
    expect(component.detalle()).toEqual(detalle);
    expect(component.secciones().map((item) => item.clave)).toEqual(['materiasPrimas', 'calidad']);
  });

  it('conserva todos los controles y desviaciones devueltos por el backend', () => {
    api.consultarLote.mockReturnValue(of({ data: {
      controlesCalidad: [{ parametro: 'Temperatura' }, { parametro: 'Peso' }],
      desviaciones: [{ resultado: 'NO_CONFORME', accionesCorrectivas: [{ responsable: 'Calidad' }] }],
    } }));
    component.seleccionar({ lote: 'PT-2' });
    expect((component.detalle()?.['controlesCalidad'] as unknown[]).length).toBe(2);
    expect((component.detalle()?.['desviaciones'] as unknown[]).length).toBe(1);
    expect(component.mostrarRelacionado(component.detalle()?.['desviaciones'])).toContain('Responsable: Calidad');
  });

  it('maneja respuestas vacías y errores HTTP relevantes', async () => {
    api.buscarLotes.mockReturnValueOnce(of({ data: { filas: [], total: 0 } }));
    component.buscar();
    expect(component.pagina().filas).toEqual([]);

    for (const status of [401, 403, 404, 409, 422]) {
      api.consultarLote.mockReturnValueOnce(throwError(() => ({ status })));
      component.seleccionar({ lote: `L-${status}` });
      await Promise.resolve();
      expect(component.error().length).toBeGreaterThan(0);
    }
  });

  it('descarga el PDF del lote seleccionado', () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:test'), revokeObjectURL: vi.fn() });
    api.descargarPdf.mockReturnValue(of(new HttpResponse({
      body: new Blob(['pdf']), headers: new HttpHeaders({ 'content-disposition': 'attachment; filename="invima.pdf"' }),
    })));
    component.seleccionar({ lote: 'PT-3', productoId: 'p-3' });
    component.descargar();
    expect(api.descargarPdf).toHaveBeenCalledWith('PT-3', 'p-3', undefined);
    expect(click).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('consulta el impacto de un lote de materia prima sin alterar cantidades', () => {
    const impacto = {
      productosTerminados: [{ lote: 'PT-1', cantidad: 15 }, { lote: 'PT-2', cantidad: 9 }],
      clientes: [{ nombre: 'Cliente A', cantidadEntregada: 4 }],
    };
    api.consultarMateriaPrima.mockReturnValue(of({ data: impacto }));
    component.cambiarTipo('materiaPrima');
    component.consultaInversa.setValue({ productoId: 'mp-1', lote: 'MP-2026' });
    component.consultarInversa();
    expect(api.consultarMateriaPrima).toHaveBeenCalledWith('mp-1', 'MP-2026');
    expect(component.detalle()).toEqual(impacto);
    expect((component.detalle()?.['productosTerminados'] as { cantidad: number }[]).map((item) => item.cantidad)).toEqual([15, 9]);
  });

  it('destaca la sección hacia adelante y conserva entregas, existencias y movimientos sin duplicarlos', () => {
    const adelante = {
      despachos: [{ cantidad: 8 }], traslados: [{ cantidad: 3 }], existenciasPorBodega: [{ cantidadRestante: 12 }],
    };
    api.consultarLote.mockReturnValue(of({ data: { trazabilidadHaciaAdelante: adelante } }));
    component.seleccionar({ lote: 'PT-A' });
    const seccion = component.secciones().find((item) => item.clave === 'trazabilidadHaciaAdelante');
    expect(seccion?.titulo).toBe('Trazabilidad hacia adelante');
    expect(seccion?.valor).toEqual(adelante);
    expect(component.mostrarRelacionado(seccion?.valor).match(/Cantidad: 8/g)?.length).toBe(1);
    expect(component.estadoClase('ENTREGA_COMERCIAL')).toBe('commercial');
    expect(component.estadoClase('TRASLADO_INTERNO')).toBe('transfer');
    expect(component.estadoClase('OTRO_MOVIMIENTO')).toBe('other');
  });

  it('exige producto y lote en la consulta inversa', () => {
    component.cambiarTipo('materiaPrima');
    component.consultarInversa();
    expect(api.consultarMateriaPrima).not.toHaveBeenCalled();
    expect(component.error()).toContain('producto y el lote');
  });
});
  beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));

