import { API_CONFIG } from '../../../core/config/api.config';
import '@angular/compiler';
import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { of } from 'rxjs';
import { InformesService } from './informes.service';

describe('InformesService', () => {
  let service: InformesService;
  let http: { get: ReturnType<typeof vi.fn> };
  const base = `${API_CONFIG.BASE_URL}/trazabilidad/lotes`;

  beforeEach(() => {
    http = { get: vi.fn(() => of({ data: [] })) };
    TestBed.configureTestingModule({ providers: [{ provide: HttpClient, useValue: http }] });
    service = TestBed.runInInjectionContext(() => new InformesService());
  });

  it('busca lotes enviando fechas, filtros y paginación', () => {
    service
      .buscarLotes({
        fechaDesde: '2026-10-01',
        fechaHasta: '2026-10-18',
        lote: 'L-10',
        pagina: 2,
        limite: 25,
      })
      .subscribe();
    const [url, options] = http.get.mock.calls[0];
    expect(url).toBe(base);
    expect(options.params.get('fechaDesde')).toBe('2026-10-01');
    expect(options.params.get('fechaHasta')).toBe('2026-10-18');
    expect(options.params.get('lote')).toBe('L-10');
    expect(options.params.get('pagina')).toBe('2');
    expect(options.params.get('limite')).toBe('25');
  });

  it('consulta un lote con sus identificadores para evitar ambigüedad', () => {
    service.consultarLote('LOTE 1/2', 'producto-1', 'orden-1').subscribe();
    const [url, options] = http.get.mock.calls[0];
    expect(url).toBe(`${base}/LOTE%201%2F2`);
    expect(options.params.get('productoId')).toBe('producto-1');
    expect(options.params.get('ordenProduccionId')).toBe('orden-1');
  });

  it('solicita el PDF como blob observado', () => {
    service.descargarPdf('L-1', 'p-1', 'o-1').subscribe();
    expect(http.get).toHaveBeenCalledWith(
      `${base}/L-1/pdf`,
      expect.objectContaining({
        responseType: 'blob',
        observe: 'response',
        context: expect.anything(),
      }),
    );
  });

  it('consulta trazabilidad inversa codificando producto y lote de materia prima', () => {
    service.consultarMateriaPrima('MP 01', 'LOTE/ORIGEN').subscribe();
    expect(http.get).toHaveBeenCalledWith(
      `${API_CONFIG.BASE_URL}/trazabilidad/materias-primas/MP%2001/lotes/LOTE%2FORIGEN`,
      expect.objectContaining({ context: expect.anything() }),
    );
  });
});
beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
