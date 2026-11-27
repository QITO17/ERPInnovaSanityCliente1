import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { SessionService } from '../../core/auth/session.service';
import { DocumentoManual } from './manuales.model';
import { Manuales } from './manuales';
import { ManualesService } from './manuales.service';
import { articulosManual, buscarManuales, capituloDesdeRuta, pdfCapitulo } from './manuales.utils';

const documento: DocumentoManual = {
  version: '1.0',
  updatedAt: '2026-11-26',
  title: 'Manual de usuario',
  organization: 'El Príncipe',
  introduction: 'Guías de trabajo.',
  gettingStarted: [],
  glossary: [],
  chapters: [
    {
      id: 'recepcion',
      number: 4,
      title: 'Recepción',
      icon: 'local_shipping',
      description: 'Ingreso de productos.',
      articles: [
        {
          id: 'nueva-recepcion',
          title: 'Crear una recepción',
          summary: 'Busca al proveedor y registra productos.',
          route: '/recepcion',
          permission: 'Recepcion.Ver',
          keywords: ['proveedor', 'NIT'],
          before: 'Proveedor activo.',
          steps: ['Busca por nombre o documento.', 'Guarda la recepción.'],
          result: 'Recepción en proceso.',
          faq: [{ question: '¿Cómo adjunto un PDF?', answer: 'Abre Documentos adjuntos.' }],
          related: ['conteo-fisico'],
        },
      ],
    },
    {
      id: 'inventario',
      number: 5,
      title: 'Inventarios',
      icon: 'inventory_2',
      description: 'Control de existencias.',
      articles: [
        {
          id: 'conteo-fisico',
          title: 'Guardar un conteo físico',
          summary: 'Revisa las diferencias.',
          route: '/inventario',
          permission: 'Inventario.Ver',
          keywords: ['ajuste', 'AJN'],
          before: 'Elige una bodega.',
          steps: ['Agrega productos.', 'Guarda la cantidad contada.'],
          result: 'Ajuste aplicado.',
          faq: [{ question: '¿Quién aplica?', answer: 'Un usuario con permisos para ajustar.' }],
          related: ['nueva-recepcion'],
        },
      ],
    },
  ],
};

describe('Búsqueda del manual', () => {
  it('encuentra preguntas naturales sin depender de tildes ni mayúsculas', () => {
    expect(
      buscarManuales(documento, '¿Cómo guardar un CONTEO fisico?').map((r) => r.article.id),
    ).toEqual(['conteo-fisico']);
    expect(buscarManuales(documento, 'no me deja guardar el conteo')[0].article.id).toBe(
      'conteo-fisico',
    );
    expect(buscarManuales(documento, 'adjunto PDF')[0].article.id).toBe('nueva-recepcion');
    expect(buscarManuales(documento, 'NIT')[0].article.id).toBe('nueva-recepcion');
    expect(buscarManuales(documento, 'recepciones')[0].article.id).toBe('nueva-recepcion');
  });

  it('combina términos y capítulo y maneja una búsqueda sin resultados', () => {
    expect(buscarManuales(documento, 'guardar', 'recepcion')).toHaveLength(1);
    expect(buscarManuales(documento, 'proveedor', 'inventario')).toEqual([]);
    expect(buscarManuales(documento, 'palabra-inexistente')).toEqual([]);
    expect(articulosManual(null)).toEqual([]);
  });

  it('vincula la ayuda con el módulo actual y los PDF de cada capítulo', () => {
    expect(capituloDesdeRuta('/recepcion/123?x=1')).toBe('recepcion');
    expect(capituloDesdeRuta('/cargos')).toBe('maestros');
    expect(capituloDesdeRuta('/ventas/pedidos')).toBe('produccion');
    expect(capituloDesdeRuta('/reportes/trazabilidad-calidad')).toBe('informes');
    expect(capituloDesdeRuta('/manuales')).toBeNull();
    expect(pdfCapitulo(4, 'recepcion')).toBe('/manuales/capitulo-04-recepcion.pdf');
  });
});

describe('Pantalla de manuales', () => {
  let parametros: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let obtener: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    parametros = new BehaviorSubject(convertToParamMap({}));
    obtener = vi.fn(() => of(documento));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: parametros, snapshot: { queryParams: {} } },
        },
        { provide: ManualesService, useValue: { obtener } },
        { provide: SessionService, useValue: { hasPermission: () => false } },
      ],
    });
  });

  it('abre una guía desde el enlace y conserva ayuda sin conceder permisos al módulo', async () => {
    parametros.next(convertToParamMap({ articulo: 'nueva-recepcion' }));
    const fixture = TestBed.createComponent(Manuales);
    fixture.detectChanges();
    await fixture.whenStable();
    const node = fixture.nativeElement as HTMLElement;
    expect(node.querySelector('.article-sheet h2')?.textContent).toBe('Crear una recepción');
    expect(node.querySelectorAll('.steps-list li')).toHaveLength(2);
    expect(node.querySelector('.module-action a')).toBeNull();
    expect(node.querySelector('.article-tools a')?.getAttribute('href')).toBe(
      '/manuales/capitulo-04-recepcion.pdf',
    );
    expect(node.querySelector('.related-section')?.textContent).toContain(
      'Guardar un conteo físico',
    );
  });

  it('actualiza la búsqueda, el enlace y los resultados sin enviar HTML a la página', () => {
    const fixture = TestBed.createComponent(Manuales);
    fixture.detectChanges();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = 'conteo';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.guide-card')).toHaveLength(1);
    expect(navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: expect.objectContaining({ q: 'conteo' }),
        replaceUrl: true,
      }),
    );
    fixture.componentInstance.buscar('<img src=x onerror=alert(1)>');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.querySelector('.empty-state')?.textContent).toContain(
      'No encontramos',
    );
  });

  it('permite reintentar una carga fallida', () => {
    obtener.mockReturnValueOnce(throwError(() => new Error('Sin conexión')));
    const fixture = TestBed.createComponent(Manuales);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No pudimos cargar');
    fixture.componentInstance.cargar();
    fixture.detectChanges();
    expect(fixture.componentInstance.documento()?.version).toBe('1.0');
    expect(fixture.nativeElement.querySelector('.search-box')).not.toBeNull();
  });

  it('muestra una salida útil para un artículo que no existe', () => {
    parametros.next(convertToParamMap({ articulo: 'guia-no-existente' }));
    const fixture = TestBed.createComponent(Manuales);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No encontramos esa guía');
  });
});

describe('Carga del contenido de ayuda', () => {
  it('comparte la descarga del contenido y permite volver a cargar después de un error', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(ManualesService);
    const http = TestBed.inject(HttpTestingController);
    service.obtener().subscribe({ error: () => {} });
    http.expectOne('/manuales/contenido.json').flush('Error', { status: 500, statusText: 'Error' });
    const recibido = vi.fn();
    service.obtener().subscribe(recibido);
    http.expectOne('/manuales/contenido.json').flush(documento);
    service.obtener().subscribe(recibido);
    http.expectNone('/manuales/contenido.json');
    expect(recibido).toHaveBeenCalledTimes(2);
    http.verify();
  });
});
