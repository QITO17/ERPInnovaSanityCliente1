import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fechaHoyColombia } from '../../shared/fecha';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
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
import { InspeccionEjecucionComponent } from '../calidad/pages/inspeccion-ejecucion/inspeccion-ejecucion.component';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';

// Permisos activos del rol Jefe de planta, verificados el 14 de diciembre de 2026.
const permisosJefePlanta = [
  'Inventario.Ver',
  'produccion.cambiar_bodega_destino',
  'produccion.cerrar',
  'produccion.control.editar',
  'produccion.control.ver',
  'produccion.crear',
  'produccion.editar',
  'produccion.mermas.registrar',
  'produccion.orden.cancelar',
  'produccion.ver',
];

function iniciarSesionJefePlanta(): SessionService {
  const session = TestBed.inject(SessionService);
  session.setSession({
    usuario: {
      id: 'pcc-prueba', nombre: 'Usuario PCC de prueba', usuario: 'pcc.prueba',
      correo: 'pcc@example.test', estado: true, cargoId: null, cargo: null,
    },
    rol: {
      id: 'jefe-planta', nombre: 'Jefe de planta', descripcion: '', estado: true,
      createdAt: '', updatedAt: '',
    },
    permisos: permisosJefePlanta.map((nombre, i) => ({ id: String(i), nombre, modulo: '' })),
    menus: [],
  });
  return session;
}

@Component({ standalone: true, template: 'Inicio de prueba' })
class InicioPruebaJefePlanta {}

describe('Acceso de Jefe de planta a las rutas reales de Calidad', () => {
  it('bloquea Calidad al escribir la URL y mantiene permitido el acceso a PCC', async () => {
    const principal = routes.find(r => r.path === '' && r.children)!;
    const calidad = principal.children!.find(r => r.path === 'calidad')!;
    const produccion = principal.children!.find(r => r.path === 'produccion')!;
    const control = produccion.children!.find(r => r.path === 'control')!;
    TestBed.configureTestingModule({ providers: [
      provideRouter([
        { path: 'home', component: InicioPruebaJefePlanta },
        { path: '403', component: InicioPruebaJefePlanta },
        calidad,
        { path: 'produccion', children: [{ ...control, loadComponent: undefined, component: InicioPruebaJefePlanta }] },
      ]),
      { provide: AuthService, useValue: { getProfile: vi.fn() } },
    ] });
    const session = iniciarSesionJefePlanta();
    expect(session.isAdministrator()).toBe(false);
    expect(session.hasPermission('produccion.control.ver')).toBe(true);
    expect(session.hasPermission('calidad.ver')).toBe(false);
    expect(session.hasPermission('inspecciones.cerrar')).toBe(false);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/produccion/control');
    expect(TestBed.inject(Router).url).toBe('/produccion/control');
    for (const url of [
      '/calidad', '/calidad/configuracion', '/calidad/formatos',
      '/calidad/inspecciones', '/calidad/inspecciones/inspeccion-prueba',
      '/calidad/acciones-correctivas',
    ]) {
      await harness.navigateByUrl(url);
      expect(TestBed.inject(Router).url, url).toBe('/403');
    }
    expect(TestBed.inject(AuthService).getProfile).not.toHaveBeenCalled();
  });

  it('oculta todo el menú de Calidad para la sesión real de Jefe de planta', () => {
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), { provide: AuthService, useValue: { logout: vi.fn() } },
    ] });
    iniciarSesionJefePlanta();
    const fixture = TestBed.createComponent(MainLayoutComponent);
    fixture.componentInstance.calidadExpanded.set(true);
    fixture.componentInstance.produccionExpanded.set(true);
    fixture.detectChanges();
    const links = [...fixture.nativeElement.querySelectorAll('a')].map((a: any) => a.getAttribute('href'));
    expect(links).toContain('/produccion/control');
    expect(links.some((url: string) => url?.startsWith('/calidad'))).toBe(false);
    expect(fixture.componentInstance.puedeCalidad()).toBe(false);
  });
});

describe('Permisos para operar inspecciones', () => {
  it.each([
    { permisos: ['produccion.control.ver'], edita: false, cierra: false },
    { permisos: ['inspecciones.ver'], edita: false, cierra: false },
    { permisos: ['inspecciones.ver', 'inspecciones.editar'], edita: true, cierra: false },
    { permisos: ['inspecciones.ver', 'inspecciones.cerrar'], edita: false, cierra: true },
  ])('separa consulta, edición y cierre: $permisos', ({ permisos, edita, cierra }) => {
    const guardarRespuestas = vi.fn(), cerrarInspeccion = vi.fn();
    TestBed.configureTestingModule({ providers: [
      { provide: SessionService, useValue: { hasPermission: (p: string) => permisos.includes(p) } },
      { provide: Router, useValue: { navigate: vi.fn() } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'i' } } } },
      { provide: CalidadApiService, useValue: {
        guardarRespuestas, cerrarInspeccion,
        obtenerInspeccion: () => of({ data: { id: 'i', fechaInspeccion: fechaHoyColombia(), estado: 'EN_PROCESO', version: { secciones: [] } } }),
      } },
    ] });
    TestBed.overrideComponent(InspeccionEjecucionComponent, { remove: { imports: [AppHeader, AppFooter] }, add: { schemas: [NO_ERRORS_SCHEMA] } });
    const fixture = TestBed.createComponent(InspeccionEjecucionComponent);
    const c = fixture.componentInstance;
    fixture.detectChanges();
    expect(c.editable()).toBe(edita);
    const botones = [...fixture.nativeElement.querySelectorAll('footer button')].map((b: any) => b.textContent.trim());
    expect(botones.some((b: string) => b.includes('Guardar'))).toBe(edita);
    expect(botones.some((b: string) => b.includes('Cerrar inspección'))).toBe(cierra);
    if (!edita) { c.guardar(); expect(guardarRespuestas).not.toHaveBeenCalled(); }
    if (!cierra) { c.cerrar(); expect(cerrarInspeccion).not.toHaveBeenCalled(); }
  });
});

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
      ],
    });
    if (plantillaReal)
      TestBed.overrideComponent(ControlProduccionComponent, {
        remove: { imports: [AppHeader, AppFooter] },
        add: { schemas: [NO_ERRORS_SCHEMA] },
      });
    else
      TestBed.overrideComponent(ControlProduccionComponent, { set: { template: '', imports: [] } });
    iniciarSesionJefePlanta();
    const fixture = TestBed.createComponent(ControlProduccionComponent);
    return { fixture, c: fixture.componentInstance, navigate };
  }

  it('Jefe de planta solicita desde la orden y recibe confirmación sin entrar a Calidad ni poder abrir inspecciones', async () => {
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
      permisos: ['produccion.formulas.ver'],
      visibles: ['/produccion/formulas'],
      ocultos: ['/produccion/ordenes', '/produccion/control'],
    },
    {
      permisos: ['calidad.configuracion.ver', 'inspecciones.ver'],
      visibles: ['/calidad/configuracion', '/calidad/inspecciones'],
      ocultos: ['/calidad/formatos', '/calidad/acciones-correctivas', '/produccion/control'],
    },
    {
      permisos: ['calidad.formatos.ver'],
      visibles: ['/calidad/formatos'],
      ocultos: ['/calidad/configuracion', '/calidad/inspecciones'],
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
  it('una persona con permiso de consulta no puede iniciar inspecciones programadas ni libres', () => {
    const iniciarInspeccion = vi.fn(), open = vi.fn();
    TestBed.configureTestingModule({ providers: [
      { provide: Router, useValue: { navigate: vi.fn() } },
      { provide: MatDialog, useValue: { open } },
      { provide: MatSnackBar, useValue: { open: vi.fn() } },
      { provide: SessionService, useValue: { hasPermission: (p: string) => p === 'inspecciones.ver' } },
      { provide: CalidadApiService, useValue: {
        programacionesPendientes: () => of({ data: [{ id: 'p', formato: { id: 'f', nombre: 'Control' } }] }),
        formatosOperativos: () => of({ data: [{ id: 'f', nombre: 'Control' }] }),
        listarInspecciones: () => of({ data: [] }), solicitudesProduccion: () => of({ data: [] }), iniciarInspeccion,
      } },
    ] });
    TestBed.overrideComponent(InspeccionesCalidadComponent, { remove: { imports: [AppHeader, AppFooter] }, add: { schemas: [NO_ERRORS_SCHEMA] } });
    const fixture = TestBed.createComponent(InspeccionesCalidadComponent);
    fixture.detectChanges();
    const botones = [...fixture.nativeElement.querySelectorAll('button')];
    expect(botones.some((b: any) => b.textContent.includes('Iniciar'))).toBe(false);
    fixture.componentInstance.iniciar({ id: 'f' } as any);
    expect(open).not.toHaveBeenCalled();
    expect(iniciarInspeccion).not.toHaveBeenCalled();
  });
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
