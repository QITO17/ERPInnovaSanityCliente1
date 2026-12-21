import { Component } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MainLayoutComponent } from '../../../core/layouts/main-layout.component';
import { HomeComponent } from '../../modules/home/pages/home/home';
import { JwtService } from '../auth/jwt.service';
import { SessionService } from '../auth/session.service';
import { TokenStorageService } from '../auth/token-storage.service';
import { API_CONFIG } from '../config/api.config';
import { LoginResponse } from '../interfaces/login-response.interface';
import { AuthGuard } from './auth.guard';
import { PermissionGuard } from './permission.guard';

@Component({ selector: 'app-login-prueba', standalone: true, template: 'Inicio de sesión' })
class LoginPrueba {}

@Component({ selector: 'app-reporte-prueba', standalone: true, template: 'Consulta protegida' })
class ReportePrueba {}

const perfil: Omit<LoginResponse, 'token' | 'refreshToken'> = {
  usuario: {
    id: 'usuario-consulta',
    nombre: 'Ana Consulta',
    usuario: 'ana',
    cargoId: null,
    cargo: null,
    correo: 'ana@example.com',
    estado: true,
  },
  rol: {
    id: 'rol-consulta',
    nombre: 'Consulta',
    descripcion: '',
    estado: true,
    createdAt: '',
    updatedAt: '',
  },
  permisos: [{ id: 'permiso-reporte', nombre: 'reportes.trazabilidad.ver', modulo: 'Reportes' }],
  menus: [],
};

describe('Recuperación de la sesión después de recargar', () => {
  const perfilUrl = `${API_CONFIG.BASE_URL}${API_CONFIG.AUTH.PROFILE}`;
  let http: HttpTestingController;
  let session: SessionService;
  let harness: RouterTestingHarness;
  const tokenValido = {
    hasValidToken: vi.fn(() => true),
    clearInvalidSession: vi.fn(),
  };

  beforeEach(async () => {
    tokenValido.hasValidToken.mockReturnValue(true);
    tokenValido.clearInvalidSession.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'auth/login', component: LoginPrueba },
          { path: '403', component: ReportePrueba },
          {
            path: '',
            component: MainLayoutComponent,
            canActivate: [AuthGuard],
            children: [
              { path: 'home', component: HomeComponent },
              {
                path: 'reportes/trazabilidad-producto',
                component: ReportePrueba,
                canActivate: [PermissionGuard],
                data: { permission: 'reportes.trazabilidad.ver' },
              },
            ],
          },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: JwtService, useValue: tokenValido },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    session = TestBed.inject(SessionService);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    http.verify();
    TestBed.inject(TokenStorageService).clear();
  });

  async function esperarPerfil(): Promise<TestRequest> {
    let peticion: TestRequest | undefined;
    await vi.waitFor(() => {
      peticion = http.expectOne(perfilUrl);
    });
    return peticion!;
  }

  it('carga usuario y permisos antes de mostrar Home y Reportes en el sidebar', async () => {
    const navegacion = harness.navigateByUrl('/home');
    const peticion = await esperarPerfil();

    expect(session.isAuthenticated()).toBe(false);
    expect(harness.routeNativeElement?.querySelector('.global-sidebar')).toBeFalsy();

    peticion.flush({ success: true, message: 'OK', data: perfil });
    await navegacion;

    expect(session.userName()).toBe('Ana Consulta');
    expect(harness.routeNativeElement?.querySelector('.hero-copy h1')?.textContent).toContain(
      'Ana',
    );
    expect(harness.routeNativeElement?.querySelector('.global-sidebar nav')?.textContent).toContain(
      'Reportes',
    );
    expect(harness.routeNativeElement?.querySelector('.modules-grid')?.textContent).toContain(
      'Reportes',
    );
    http.expectNone(perfilUrl);
  });

  it('entra directamente a un módulo con los permisos restaurados y una sola consulta de perfil', async () => {
    const navegacion = harness.navigateByUrl('/reportes/trazabilidad-producto');
    (await esperarPerfil()).flush({ success: true, message: 'OK', data: perfil });
    await navegacion;

    expect(TestBed.inject(Router).url).toBe('/reportes/trazabilidad-producto');
    expect(harness.routeNativeElement?.textContent).toContain('Consulta protegida');
    await harness.navigateByUrl('/home');
    http.expectNone(perfilUrl);
  });

  it('redirige al login sin montar la app cuando el token no es válido', async () => {
    tokenValido.hasValidToken.mockReturnValue(false);
    await harness.navigateByUrl('/home');

    expect(tokenValido.clearInvalidSession).toHaveBeenCalledOnce();
    expect(TestBed.inject(Router).url).toBe('/auth/login');
    expect(harness.routeNativeElement?.querySelector('.global-sidebar')).toBeFalsy();
    http.expectNone(perfilUrl);
  });

  it('recupera el perfil con refresh cuando se recarga con access token vencido', async () => {
    tokenValido.hasValidToken.mockReturnValue(false);
    TestBed.inject(TokenStorageService).setRefreshToken('renovable');
    const navegacion = harness.navigateByUrl('/home');
    await vi.waitFor(() => {
      http.expectOne(`${API_CONFIG.BASE_URL}${API_CONFIG.AUTH.REFRESH}`).flush({
        success: true,
        data: { token: 'nuevo', refreshToken: 'renovado' },
      });
    });
    (await esperarPerfil()).flush({ success: true, data: perfil });
    await navegacion;
    expect(TestBed.inject(Router).url).toBe('/home');
    expect(session.isAuthenticated()).toBe(true);
    expect(tokenValido.clearInvalidSession).not.toHaveBeenCalled();
  });

  it('redirige al login si el servidor rechaza el perfil', async () => {
    const navegacion = harness.navigateByUrl('/home');
    (await esperarPerfil()).flush(
      { message: 'Sesión inválida' },
      { status: 401, statusText: 'Unauthorized' },
    );
    await navegacion;

    expect(TestBed.inject(Router).url).toBe('/auth/login');
    expect(session.isAuthenticated()).toBe(false);
    expect(harness.routeNativeElement?.querySelector('.global-sidebar')).toBeFalsy();
  });

  it('mantiene ocultos los accesos y rechaza módulos sin permiso después de recargar', async () => {
    const navegacion = harness.navigateByUrl('/reportes/trazabilidad-producto');
    (await esperarPerfil()).flush({
      success: true,
      message: 'OK',
      data: { ...perfil, permisos: [] },
    });
    await navegacion;

    expect(TestBed.inject(Router).url).toBe('/403');
    await harness.navigateByUrl('/home');
    expect(
      harness.routeNativeElement?.querySelector('.global-sidebar nav')?.textContent,
    ).not.toContain('Reportes');
    expect(harness.routeNativeElement?.querySelector('.modules-grid')?.textContent).not.toContain(
      'Reportes',
    );
    http.expectNone(perfilUrl);
  });

  it('cerrar sesión desde el sidebar limpia la sesión que usa Home', async () => {
    session.setSession(perfil);
    const layout = await harness.navigateByUrl('/home', MainLayoutComponent);
    http.expectNone(perfilUrl);
    layout.cerrarSesion();

    expect(session.isAuthenticated()).toBe(false);
    expect(session.permissions()).toEqual([]);
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/auth/login'));
  });
});
