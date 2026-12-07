import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';
import { SessionService } from '../../core/auth/session.service';
import { AuthService } from '../../core/auth/auth.service';
import { MainLayoutComponent } from '../../../core/layouts/main-layout.component';
import { AppHeader } from '../../layouts/components/app-header/app-header';
import { AppFooter } from '../../layouts/components/app-footer/app-footer';
import { ControlProduccionComponent } from './pages/control-produccion/control-produccion.component';
import { ControlProduccionService } from './services/control-produccion.service';
import { InspeccionesCalidadComponent } from '../calidad/pages/inspecciones-calidad/inspecciones-calidad.component';
import { CalidadApiService } from '../calidad/services/calidad-api.service';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

const estado = (estado: string, liberada = false) => ({
  estado,
  liberada,
  etiqueta: liberada ? 'Liberada por Calidad' : 'Solicitud enviada a Calidad',
  solicitudesPendientes: liberada ? 0 : 1,
  inspeccionesAbiertas: 0,
  formatosPendientes: [],
});
const detalle = () => ({
  orden: {
    id: 'op',
    numero: 'OP-1',
    tipoOrden: 'OP',
    estado: 'EN_PRODUCCION',
    fecha: '2026-12-06',
    responsable: { nombre: 'PCC' },
    movimientoSalida: { id: 'salida', numeroDocumento: 'SA-1' },
  },
  estadoCalidad: estado('PENDIENTE'),
  resultados: [],
  consumosMp: [],
  mermas: [],
  motivos: [],
  parciales: [],
});
const contexto = (liberada = false) => ({
  estadoCalidad: estado(liberada ? 'LIBERADA' : 'SOLICITADA', liberada),
  formatos: [
    {
      id: 'f',
      codigo: 'F1',
      nombre: 'Control final',
      versionPublicada: { numeroVersion: 1 },
      estadoEjecucion: 'PENDIENTE',
      cantidadInspecciones: 0,
    },
  ],
  productos: [],
  inspecciones: [],
  solicitudes: [],
});

describe('Solicitud de Calidad desde PCC', () => {
  function preparar(api: object, plantillaReal = false) {
    const navigate = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: ControlProduccionService, useValue: { listar: () => of({ data: [] }), ...api } },
        { provide: Router, useValue: { navigate } },
        {
          provide: SessionService,
          useValue: {
            hasPermission: (p: string) =>
              ['produccion.control.ver', 'produccion.cerrar'].includes(p),
          },
        },
      ],
    });
    if (plantillaReal)
      TestBed.overrideComponent(ControlProduccionComponent, {
        remove: { imports: [AppHeader, AppFooter] },
        add: { schemas: [NO_ERRORS_SCHEMA] },
      });
    else
      TestBed.overrideComponent(ControlProduccionComponent, { set: { template: '', imports: [] } });
    const fixture = TestBed.createComponent(ControlProduccionComponent);
    return { fixture, c: fixture.componentInstance, navigate };
  }

  it('PCC ve Calidad, solicita desde el botón y recibe confirmación sin salir de la orden ni tener permisos de Calidad', async () => {
    const respuesta = new Subject<any>();
    const solicitarInspeccion = vi.fn(() => respuesta);
    const popup = vi
      .spyOn(Swal, 'fire')
      .mockResolvedValue({ isConfirmed: true, isDenied: false, isDismissed: false });
    const { fixture, c, navigate } = preparar(
      {
        obtener: () => of({ data: detalle() }),
        obtenerCalidad: () => of({ data: contexto() }),
        solicitarInspeccion,
      },
      true,
    );
    fixture.detectChanges();
    c.abrirOrden('op');
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const tab = [...element.querySelectorAll('.section-tabs button')].find((b) =>
      b.textContent?.includes('Calidad'),
    ) as HTMLButtonElement;
    expect(tab).toBeTruthy();
    tab.click();
    await fixture.whenStable();
    expect(element.querySelector('.quality-section')?.textContent?.toLowerCase()).toContain(
      'equipo de calidad',
    );
    const select = element.querySelector('.quality-launcher select') as HTMLSelectElement;
    select.value = 'f';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    const boton = element.querySelector('.quality-launcher button') as HTMLButtonElement;
    expect(boton.disabled).toBe(false);
    boton.click();
    boton.click();
    expect(solicitarInspeccion).toHaveBeenCalledOnce();
    expect(solicitarInspeccion).toHaveBeenCalledWith('op', { formatoId: 'f', productoId: null });
    respuesta.next({ data: { id: 'solicitud' } });
    respuesta.complete();
    await fixture.whenStable();
    expect(popup).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Solicitud enviada a Calidad' }),
    );
    expect(navigate).not.toHaveBeenCalled();
    expect(c.detalle()?.estadoCalidad?.estado).toBe('SOLICITADA');
    c.abrirInspeccion('i');
    expect(navigate).not.toHaveBeenCalled();
    popup.mockRestore();
  });

  it('sincroniza la liberación al volver a la ventana sin perder cantidades capturadas y bloquea cierre si falla la actualización', () => {
    const obtenerCalidad = vi
      .fn()
      .mockReturnValueOnce(of({ data: contexto(false) }))
      .mockReturnValueOnce(of({ data: contexto(true) }))
      .mockReturnValueOnce(throwError(() => new Error('Sin conexión')));
    const { c } = preparar({ obtenerCalidad });
    c.ngOnInit();
    c.detalle.set({
      ...detalle(),
      resultados: [{ registrado: true, cantidadProducida: 5 }],
    } as any);
    c.cantidades.set({ p: 7.5 });
    c.cargarCalidad();
    expect(c.produccionListaParaCerrar).toBe(false);
    window.dispatchEvent(new Event('focus'));
    expect(c.produccionListaParaCerrar).toBe(true);
    expect(c.cantidades()).toEqual({ p: 7.5 });
    c.cargarCalidad();
    expect(c.errorCalidad()).toBeTruthy();
    expect(c.produccionListaParaCerrar).toBe(false);
    c.ngOnDestroy();
  });

  it('utiliza endpoints de PCC para leer y solicitar, sin depender de los endpoints protegidos de Calidad', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(ControlProduccionService),
      http = TestBed.inject(HttpTestingController);
    service.obtenerCalidad('op').subscribe();
    http
      .expectOne((r) => r.url.endsWith('/produccion/control/ordenes/op/calidad'))
      .flush({ data: contexto() });
    service.solicitarInspeccion('op', { formatoId: 'f', productoId: null }).subscribe();
    http
      .expectOne((r) => r.url.endsWith('/produccion/control/ordenes/op/calidad/solicitudes'))
      .flush({ data: {} });
    http.verify();
  });
});

describe('Visibilidad del menú lateral', () => {
  it.each([
    {
      permisos: [],
      visibles: ['/home', '/manuales'],
      ocultos: ['/inventario', '/recepcion', '/maestros', '/administracion', '/produccion/control'],
    },
    {
      permisos: ['produccion.control.ver'],
      visibles: ['/produccion/control'],
      ocultos: [
        '/produccion/formulas',
        '/produccion/ordenes',
        '/calidad/inspecciones',
        '/administracion',
      ],
    },
    {
      permisos: ['calidad.ver', 'inspecciones.ver'],
      visibles: ['/calidad/configuracion', '/calidad/formatos', '/calidad/inspecciones'],
      ocultos: ['/calidad/acciones-correctivas', '/produccion/control'],
    },
    {
      permisos: ['Productos.Ver', 'Roles.Ver'],
      visibles: ['/maestros', '/administracion'],
      ocultos: ['/inventario', '/ventas/pedidos', '/produccion/control'],
    },
  ])('solo ofrece accesos permitidos: $permisos', async ({ permisos, visibles, ocultos }) => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: { logout: vi.fn() } }],
    });
    const session = TestBed.inject(SessionService);
    session.setPermissions(permisos.map((nombre, i) => ({ id: String(i), nombre, modulo: '' })));
    const fixture = TestBed.createComponent(MainLayoutComponent);
    fixture.componentInstance.calidadExpanded.set(true);
    fixture.componentInstance.produccionExpanded.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    const links = [...fixture.nativeElement.querySelectorAll('a')].map((a: any) =>
      a.getAttribute('href'),
    );
    for (const url of visibles) expect(links).toContain(url);
    for (const url of ocultos) expect(links).not.toContain(url);
  });
});

describe('Bandeja de solicitudes para el área de Calidad', () => {
  it('muestra la solicitud de PCC y permite atenderla desde su tarjeta', async () => {
    const solicitud = {
      id: 'solicitud',
      fechaSolicitud: '2026-12-06T10:00:00Z',
      orden: { numero: 'OP-1' },
      formato: { nombre: 'Control final' },
      solicitante: { nombre: 'PCC' },
    };
    const atenderSolicitudProduccion = vi.fn(() => of({ data: { id: 'inspeccion' } }));
    const navigate = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { navigate } },
        { provide: MatDialog, useValue: {} },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
        {
          provide: SessionService,
          useValue: { hasPermission: (p: string) => p === 'inspecciones.crear' },
        },
        {
          provide: CalidadApiService,
          useValue: {
            programacionesPendientes: () => of({ data: [] }),
            formatosOperativos: () => of({ data: [] }),
            listarInspecciones: () => of({ data: [] }),
            solicitudesProduccion: () => of({ data: [solicitud] }),
            atenderSolicitudProduccion,
          },
        },
      ],
    });
    TestBed.overrideComponent(InspeccionesCalidadComponent, {
      remove: { imports: [AppHeader, AppFooter] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    const fixture = TestBed.createComponent(InspeccionesCalidadComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const seccion = fixture.nativeElement.querySelector(
      'section[aria-labelledby="solicitudes-produccion-titulo"]',
    ) as HTMLElement;
    expect(seccion.textContent).toContain('OP-1');
    expect(seccion.textContent).toContain('Control final');
    (seccion.querySelector('button') as HTMLButtonElement).click();
    expect(atenderSolicitudProduccion).toHaveBeenCalledWith('solicitud');
    expect(navigate).toHaveBeenCalledWith(['/calidad/inspecciones', 'inspeccion']);
  });
});
