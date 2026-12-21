import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_CONFIG } from '../../core/config/api.config';
import { RecepcionAlertasComponent } from './recepcion-alertas.component';

describe('Alertas persistentes de Recepción para Calidad', () => {
  it('carga pendientes, conserva aviso de error y permite reintentar sin perder las alertas conocidas', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(RecepcionAlertasComponent);
    fixture.detectChanges();
    const url = `${API_CONFIG.BASE_URL}/recepciones/novedades-pendientes`;
    await vi.waitFor(() =>
      http
        .expectOne(url)
        .flush({
          data: {
            total: 2,
            recepciones: [
              { id: 'r1', numero: 'REC-1', accionesMejora: [{ id: 'a1' }, { id: 'a2' }] },
            ],
          },
        }),
    );
    expect(fixture.componentInstance.datos().total).toBe(2);
    fixture.componentInstance.actualizar();
    http.expectOne(url).flush({}, { status: 503, statusText: 'Unavailable' });
    expect(fixture.componentInstance.error()).toBe(true);
    expect(fixture.componentInstance.datos().total).toBe(2);
    fixture.componentInstance.actualizar();
    http.expectOne(url).flush({ data: { total: 0, recepciones: [] } });
    expect(fixture.componentInstance.error()).toBe(false);
    expect(fixture.componentInstance.datos().total).toBe(0);
    fixture.destroy();
    http.verify();
  });
});
