import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { SessionService } from '../auth/session.service';
import { AuthService } from '../auth/auth.service';
import { PermissionGuard } from './permission.guard';

describe('PermissionGuard', () => {
  const ejecutar = (data: Record<string, unknown>, permisos: string[]) => {
    TestBed.resetTestingModule();
    const session = {
      isAuthenticated: vi.fn(() => true),
      hasPermission: vi.fn((nombre: string) => permisos.includes(nombre)),
      hasAnyPermission: vi.fn((nombres: string[]) => nombres.some((n) => permisos.includes(n))),
      hasAllPermissions: vi.fn((nombres: string[]) => nombres.every((n) => permisos.includes(n))),
    };
    const denegado = { denied: true };
    TestBed.configureTestingModule({
      providers: [
        { provide: SessionService, useValue: session },
        { provide: AuthService, useValue: { getProfile: vi.fn(() => of(null)) } },
        { provide: Router, useValue: { createUrlTree: vi.fn(() => denegado) } },
      ],
    });
    const resultado = TestBed.runInInjectionContext(() =>
      PermissionGuard({ data } as unknown as ActivatedRouteSnapshot, {} as never),
    );
    return { resultado, denegado };
  };

  it('permite el permiso exacto requerido por la ruta', () => {
    expect(ejecutar({ permission: 'Recepcion.Ver' }, ['Recepcion.Ver']).resultado).toBe(true);
  });

  it('deniega el acceso directo a una ruta sin permiso', () => {
    const { resultado, denegado } = ejecutar({ permission: 'Proveedores.Ver' }, ['Recepcion.Ver']);
    expect(resultado).toBe(denegado);
  });

  it('distingue entre cualquiera y todos los permisos', () => {
    expect(
      ejecutar({ anyPermissions: ['Recepcion.Ver', 'Recepcion.Crear'] }, ['Recepcion.Ver']).resultado,
    ).toBe(true);
    const { resultado, denegado } = ejecutar(
      { allPermissions: ['Recepcion.Ver', 'Recepcion.Editar'] },
      ['Recepcion.Ver'],
    );
    expect(resultado).toBe(denegado);
  });
});
