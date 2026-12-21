import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { API_CONFIG } from '../config/api.config';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { refreshInterceptor } from '../interceptors/refresh.interceptor';
import { AuthService } from './auth.service';
import { SessionService } from './session.service';
import { SessionSyncService } from './session-sync.service';
import { TokenStorageService } from './token-storage.service';

describe('Renovación de sesión con peticiones concurrentes', () => {
  let http: HttpTestingController;
  let client: HttpClient;
  let storage: TokenStorageService;
  let clear: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.spyOn>;
  const refreshUrl = `${API_CONFIG.BASE_URL}${API_CONFIG.AUTH.REFRESH}`;

  beforeEach(() => {
    clear = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, refreshInterceptor])),
        provideHttpClientTesting(),
        { provide: SessionService, useValue: { clear } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
    storage = TestBed.inject(TokenStorageService);
    storage.setToken('anterior');
    storage.setRefreshToken('renovable');
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    http.verify();
    storage.clear();
  });

  function vencida(url: string, errors: number[] = []) {
    client.get(url).subscribe({ error: (error) => errors.push(error.status) });
    const req = http.expectOne(url);
    expect(req.request.headers.get('Authorization')).toBe('Bearer anterior');
    req.flush({}, { status: 401, statusText: 'Unauthorized' });
  }
  function renovar() {
    http
      .expectOne(refreshUrl)
      .flush({ success: true, data: { token: 'nuevo', refreshToken: 'renovado' } });
  }

  it('dos consultas vencidas comparten una renovación y reintentan con el token nuevo', () => {
    vencida('/datos/a');
    vencida('/datos/b');
    renovar();
    for (const url of ['/datos/a', '/datos/b']) {
      const req = http.expectOne(url);
      expect(req.request.headers.get('Authorization')).toBe('Bearer nuevo');
      req.flush({});
    }
    expect(storage.getRefreshToken()).toBe('renovado');
    expect(clear).not.toHaveBeenCalled();
  });

  it('una caída temporal libera a todos los suscriptores y permite una renovación posterior', () => {
    const errors: number[] = [];
    vencida('/datos/a', errors);
    vencida('/datos/b', errors);
    http.expectOne(refreshUrl).flush({}, { status: 503, statusText: 'Unavailable' });
    expect(errors).toEqual([503, 503]);
    expect(storage.getRefreshToken()).toBe('renovable');
    expect(clear).not.toHaveBeenCalled();
    vencida('/datos/c');
    renovar();
    http.expectOne('/datos/c').flush({});
  });

  for (const status of [403, 409, 422, 500]) {
    it(`un error ${status} de la operación después de renovar no cierra la sesión`, () => {
      const errors: number[] = [];
      vencida('/operacion', errors);
      renovar();
      http.expectOne('/operacion').flush({}, { status, statusText: 'Error de operación' });
      expect(errors).toEqual([status]);
      expect(storage.getToken()).toBe('nuevo');
      expect(clear).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });
  }

  it('una desconexión de red durante la renovación conserva las credenciales', () => {
    const errors: number[] = [];
    vencida('/datos/a', errors);
    http.expectOne(refreshUrl).error(new ProgressEvent('error'));
    expect(errors).toEqual([0]);
    expect(storage.getRefreshToken()).toBe('renovable');
    expect(clear).not.toHaveBeenCalled();
  });

  it('un refresh rechazado termina las solicitudes, limpia la sesión y lleva al login', () => {
    const errors: number[] = [];
    vencida('/datos/a', errors);
    vencida('/datos/b', errors);
    http.expectOne(refreshUrl).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(errors).toEqual([401, 401]);
    expect(storage.getRefreshToken()).toBeNull();
    expect(clear).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('una sesión sin refresh vuelve al login y no intenta renovar con un cuerpo vacío', () => {
    storage.removeRefreshToken();
    const errors: number[] = [];
    vencida('/datos/a', errors);
    http.expectNone(refreshUrl);
    expect(errors).toEqual([401]);
    expect(storage.getToken()).toBeNull();
    expect(clear).toHaveBeenCalled();
  });
});

describe('Actualización de permisos sin volver a iniciar sesión', () => {
  it('consulta el perfil al recuperar el foco solo si hay una sesión abierta', () => {
    const authenticated = vi.fn(() => false);
    const getProfile = vi.fn(() => of({}));
    TestBed.configureTestingModule({
      providers: [
        { provide: SessionService, useValue: { isAuthenticated: authenticated } },
        { provide: AuthService, useValue: { getProfile } },
      ],
    });
    TestBed.inject(SessionSyncService).iniciar();
    window.dispatchEvent(new Event('focus'));
    expect(getProfile).not.toHaveBeenCalled();
    authenticated.mockReturnValue(true);
    window.dispatchEvent(new Event('focus'));
    expect(getProfile).toHaveBeenCalledOnce();
  });

  it('una caída temporal conserva la sesión y un perfil rechazado la termina', () => {
    const logout = vi.fn();
    const getProfile = vi.fn(() => throwError(() => ({ status: 503 })));
    TestBed.configureTestingModule({
      providers: [
        { provide: SessionService, useValue: { isAuthenticated: () => true } },
        { provide: AuthService, useValue: { getProfile, logout } },
      ],
    });
    TestBed.inject(SessionSyncService).iniciar();
    window.dispatchEvent(new Event('focus'));
    expect(logout).not.toHaveBeenCalled();
    getProfile.mockImplementation(() => throwError(() => ({ status: 403 })));
    window.dispatchEvent(new Event('focus'));
    expect(logout).toHaveBeenCalledOnce();
  });
});
