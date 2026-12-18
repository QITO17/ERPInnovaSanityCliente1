import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SessionService } from '../../../../core/auth/session.service';
import { HomeDashboardService } from '../../services/home-dashboard.service';
import { HomeComponent } from './home';

describe('Indicadores de producción en Inicio', () => {
  const datos = {
    anio: 2026,
    mes: 11,
    primerAnio: 2023,
    registradas: { OP: 12, OS: 4, total: 16 },
    enProduccion: { OP: 3, OS: 2, total: 5 },
    terminadas: { OP: 8, OS: 1, total: 9 },
  };
  function preparar(permisos = ['produccion.ver'], obtener = vi.fn(() => of({ data: datos }))) {
    const calidad = vi.fn(() => throwError(() => new Error('Sin conexión')));
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { navigate: vi.fn() } },
        {
          provide: SessionService,
          useValue: {
            userName: signal('Operario'),
            hasPermission: (p: string) => permisos.includes(p),
            hasAnyPermission: (ps: string[]) => ps.some((p) => permisos.includes(p)),
          },
        },
        {
          provide: HomeDashboardService,
          useValue: {
            obtenerResumenProduccion: obtener,
            obtenerResumenCalidad: calidad,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(HomeComponent);
    return { fixture, c: fixture.componentInstance, obtener, calidad };
  }

  it('muestra las cuatro cifras y consulta el mes y año elegidos en los selectores', () => {
    const { fixture, c, obtener } = preparar();
    fixture.detectChanges();
    expect(
      [...fixture.nativeElement.querySelectorAll('.production-metric dd')].map((e: any) =>
        e.textContent.trim(),
      ),
    ).toEqual(['12', '4', '5', '9']);
    const mes = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    expect(mes.value).toBe(String(c.periodoProduccion().mes));
    const anio = fixture.nativeElement.querySelectorAll('select')[1] as HTMLSelectElement;
    expect(anio.value).toBe(String(c.periodoProduccion().anio));
    mes.value = '2';
    mes.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    anio.value = '2025';
    anio.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(obtener).toHaveBeenLastCalledWith(2025, 2);
  });

  it('no consulta ni expone producción sin permiso', () => {
    const { fixture, obtener } = preparar([]);
    fixture.detectChanges();
    expect(obtener).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.production-card')).toBeNull();
  });

  it('permite ver producción con permiso de control aunque falle Calidad', () => {
    const { fixture, calidad } = preparar([
      'produccion.control.ver',
      'calidad.configuracion.ver',
    ]);
    fixture.detectChanges();
    expect(calidad).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.querySelector('.production-card')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.production-metric dd').textContent.trim()).toBe(
      '12',
    );
  });

  it('cambia de año al avanzar o retroceder un mes y respeta los límites', () => {
    const { fixture, c, obtener } = preparar();
    c.cambiarPeriodoProduccion(2025, 12);
    fixture.detectChanges();
    c.moverMesProduccion(1);
    fixture.detectChanges();
    expect(obtener).toHaveBeenLastCalledWith(2026, 1);
    const selectores = fixture.nativeElement.querySelectorAll('select');
    expect(selectores[0].value).toBe('1');
    expect(selectores[1].value).toBe('2026');
    c.moverMesProduccion(-1);
    fixture.detectChanges();
    expect(obtener).toHaveBeenLastCalledWith(2025, 12);
    c.cambiarPeriodoProduccion(1900, 1);
    c.moverMesProduccion(-1);
    expect(c.periodoProduccion()).toEqual({ anio: 1900, mes: 1 });
  });

  it('descarta respuestas de meses anteriores y permite reintentar sin mostrar cifras viejas', () => {
    const anterior = new Subject<any>();
    const obtener = vi
      .fn()
      .mockReturnValueOnce(anterior)
      .mockReturnValueOnce(throwError(() => new Error('Sin conexión')))
      .mockReturnValueOnce(of({ data: { ...datos, mes: 10 } }));
    const { fixture, c } = preparar(['produccion.ver'], obtener);
    fixture.detectChanges();
    c.cambiarPeriodoProduccion(2026, 10);
    fixture.detectChanges();
    anterior.next({ data: datos });
    expect(c.resumenProduccion()).toBeNull();
    expect(fixture.nativeElement.querySelector('.production-metrics')).toBeNull();
    const boton = fixture.nativeElement.querySelector(
      '.production-error button',
    ) as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();
    expect(obtener).toHaveBeenLastCalledWith(2026, 10);
    expect(c.resumenProduccion()?.mes).toBe(10);
    expect(c.errorProduccion()).toBe(false);
  });
});

describe('Consulta del resumen de producción', () => {
  it('envía el mes y año al endpoint de producción', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(HomeDashboardService).obtenerResumenProduccion(2025, 12).subscribe();
    const http = TestBed.inject(HttpTestingController);
    const req = http.expectOne((r) => r.url.endsWith('/produccion/dashboard/resumen'));
    expect(req.request.params.get('anio')).toBe('2025');
    expect(req.request.params.get('mes')).toBe('12');
    req.flush({ data: {} });
    http.verify();
  });
});
