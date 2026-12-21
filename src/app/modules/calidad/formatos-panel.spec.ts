import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import { SessionService } from '../../core/auth/session.service';
import { CalidadApiService } from './services/calidad-api.service';
import { ProgramacionDialogComponent } from './components/programacion-dialog/programacion-dialog.component';
import { HomeComponent } from '../home/pages/home/home';
import { HomeDashboardService } from '../home/services/home-dashboard.service';

describe('Usuarios generales del formato en el cronograma', () => {
  function preparar(permisos: string[]) {
    const api = {
      inspectoresDisponibles: vi.fn(() =>
        of({ data: [{ id: 'ana', nombre: 'Ana', correo: 'ana@test' }] }),
      ),
      inspectoresFormato: vi.fn(() => of({ data: [{ usuarioId: 'ana' }] })),
      asignarInspectoresFormato: vi.fn(() => of({ data: [] })),
      crearProgramacion: vi.fn((_body: Record<string, unknown>) => of({ data: {} })),
    };
    const close = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: CalidadApiService, useValue: api },
        {
          provide: SessionService,
          useValue: { hasPermission: (p: string) => permisos.includes(p) },
        },
        { provide: MAT_DIALOG_DATA, useValue: { formato: { id: 'f', nombre: 'BPH y EPP' } } },
        { provide: MatDialogRef, useValue: { close } },
      ],
    });
    const fixture = TestBed.createComponent(ProgramacionDialogComponent);
    fixture.detectChanges();
    return { fixture, c: fixture.componentInstance, api, close };
  }
  it('guarda usuarios a nivel de formato sin crear un cronograma ni exigir permiso de programar', () => {
    const { c, api, close } = preparar(['inspecciones.asignar']);
    expect(c.usuariosControl.value).toEqual(['ana']);
    c.guardarAsignacion();
    expect(api.asignarInspectoresFormato).toHaveBeenCalledWith('f', ['ana']);
    expect(api.crearProgramacion).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  });
  it('programar sin permiso de asignación no consulta ni modifica usuarios', () => {
    const { c, api } = preparar(['calidad.editar']);
    c.guardar();
    expect(api.inspectoresFormato).not.toHaveBeenCalled();
    expect(api.crearProgramacion).toHaveBeenCalled();
    expect(api.crearProgramacion.mock.calls[0][0]).not.toHaveProperty('usuarioIds');
  });
  it('un error al cargar los asignados no permite borrarlos al guardar el cronograma', () => {
    const { c, api } = preparar(['calidad.editar', 'inspecciones.asignar']);
    api.inspectoresFormato.mockReturnValue(
      throwError(() => ({ error: { message: 'Sin conexión' } })),
    );
    c.cargarUsuarios();
    c.guardar();
    expect(c.errorCarga()).toBe('Sin conexión');
    expect(api.crearProgramacion).not.toHaveBeenCalled();
  });
});

describe('Panel de inspecciones por cerrar en Inicio', () => {
  function preparar(permisos: string[]) {
    const pendientes = vi.fn(() =>
      of({
        data: {
          total: 1,
          puedeCerrar: false,
          inspecciones: [
            {
              id: 'i1',
              estado: 'EN_PROCESO',
              fecha: '2026-12-20',
              formato: { codigo: 'BPH', nombre: 'BPH y EPP' },
              responsables: [{ id: 'ana', nombre: 'Ana' }],
              datosPendientes: 0,
              desviacionesAbiertas: 0,
              accionesAbiertas: 0,
              listaParaCerrar: true,
            },
          ],
        },
      }),
    );
    const navigate = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { navigate } },
        {
          provide: SessionService,
          useValue: {
            userName: signal('Ana'),
            hasPermission: (p: string) => permisos.includes(p),
            hasAnyPermission: (ps: string[]) => ps.some((p) => permisos.includes(p)),
          },
        },
        {
          provide: HomeDashboardService,
          useValue: {
            obtenerInspeccionesPorCerrar: pendientes,
            obtenerResumenCalidad: () => of({ data: null }),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    return { fixture, pendientes, navigate };
  }
  it('muestra formato y responsables y permite consultar sin ofrecer cierre a quien no lo tiene', async () => {
    const { fixture, pendientes, navigate } = preparar(['inspecciones.ver']);
    await vi.waitFor(() => expect(pendientes).toHaveBeenCalled());
    fixture.detectChanges();
    const panel: HTMLElement = fixture.nativeElement.querySelector('.inspection-notifications');
    expect(panel.textContent).toContain('BPH y EPP');
    expect(panel.textContent).toContain('Ana');
    expect(panel.textContent).toContain('Pendiente de cierre por el revisor');
    panel.querySelector<HTMLButtonElement>('.inspection-notification')!.click();
    expect(navigate).toHaveBeenCalledWith(['/calidad/inspecciones', 'i1']);
    fixture.destroy();
  });
  it('sin permiso de inspecciones no consulta ni muestra información de sus responsables', () => {
    const { fixture, pendientes } = preparar([]);
    expect(pendientes).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.inspection-notifications')).toBeNull();
    fixture.destroy();
  });
});
