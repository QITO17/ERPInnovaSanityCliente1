import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, throwError } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { LoginResponse } from '../../../../core/interfaces/login-response.interface';
import { LoginComponent } from './login.component';

describe('Formulario de acceso adaptable', () => {
  const login = vi.fn();

  beforeEach(() => {
    login.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { login } },
        { provide: Router, useValue: { navigate: vi.fn(() => Promise.resolve(true)) } },
      ],
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it('asocia etiquetas y permite mostrar la contraseña sin enviar el formulario', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    const vista = fixture.nativeElement as HTMLElement;
    const usuario = vista.querySelector<HTMLInputElement>('#login-usuario')!;
    const password = vista.querySelector<HTMLInputElement>('#login-password')!;
    const toggle = vista.querySelector<HTMLButtonElement>('.toggle-password')!;
    expect(usuario.labels?.[0].textContent).toContain('Usuario');
    expect(password.labels?.[0].textContent).toContain('Contraseña');
    expect(password.autocomplete).toBe('current-password');
    expect(toggle.type).toBe('button');
    expect(toggle.getAttribute('aria-label')).toBe('Mostrar contraseña');
    toggle.click();
    fixture.detectChanges();
    expect(password.type).toBe('text');
    expect(toggle.getAttribute('aria-label')).toBe('Ocultar contraseña');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(login).not.toHaveBeenCalled();
  });

  it('muestra mensajes asociados a los campos y el mínimo de contraseña vigente', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue({ usuario: 'usuario', password: '123' });
    fixture.componentInstance.login();
    fixture.detectChanges();
    const vista = fixture.nativeElement as HTMLElement;
    expect(vista.querySelector('#login-password-error')?.textContent).toContain('4 caracteres');
    expect(vista.querySelector('#login-password')?.getAttribute('aria-invalid')).toBe('true');
    expect(vista.querySelector('#login-password')?.getAttribute('aria-describedby')).toBe(
      'login-password-error',
    );
    expect(login).not.toHaveBeenCalled();
  });

  it('presenta los errores del servidor dentro de la tarjeta con un aviso accesible', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    login.mockReturnValue(
      throwError(() => ({
        error: { message: 'No fue posible iniciar sesión. Intenta nuevamente.' },
      })),
    );
    fixture.componentInstance.form.patchValue({ usuario: 'usuario', password: 'ClaveDePrueba' });
    fixture.componentInstance.login();
    fixture.detectChanges();
    const aviso = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
    expect(aviso?.textContent).toContain('No fue posible iniciar sesión');
    expect(fixture.componentInstance.loading()).toBe(false);
  });

  it('mantiene el estado de carga y evita envíos repetidos', () => {
    const respuesta = new Subject<LoginResponse>();
    login.mockReturnValue(respuesta);
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.componentInstance.form.patchValue({ usuario: 'usuario', password: 'ClaveDePrueba' });
    fixture.componentInstance.login();
    fixture.detectChanges();
    fixture.componentInstance.login();
    const vista = fixture.nativeElement as HTMLElement;
    expect(vista.querySelector<HTMLButtonElement>('[type="submit"]')?.disabled).toBe(true);
    expect(vista.querySelector('form')?.getAttribute('aria-busy')).toBe('true');
    expect(login).toHaveBeenCalledTimes(1);
    respuesta.complete();
    fixture.detectChanges();
    expect(vista.querySelector<HTMLButtonElement>('[type="submit"]')?.disabled).toBe(false);
  });
});
