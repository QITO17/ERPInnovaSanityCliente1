import { API_CONFIG } from '../../../core/config/api.config';
import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { RecepcionService } from './recepcion';

const RECEPCION_ID = '44444444-4444-4444-8444-444444444444';

describe('RecepcionService', () => {
  let service: RecepcionService;
  let http: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
    put: ReturnType<typeof vi.fn>;
    patch: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    http = {
      get: vi.fn(() => of({ success: true, message: 'OK', data: [] })),
      post: vi.fn(() => of({ success: true, message: 'OK', data: {} })),
      put: vi.fn(() => of({ success: true, message: 'OK', data: {} })),
      patch: vi.fn(() => of({ success: true, message: 'OK', data: {} })),
      delete: vi.fn(() => of({ success: true, message: 'OK', data: null })),
    };

    TestBed.configureTestingModule({ providers: [{ provide: HttpClient, useValue: http }] });
    service = TestBed.runInInjectionContext(() => new RecepcionService());
  });

  it('usa PATCH sin payload funcional para finalizar', () => {
    service.finalizar(RECEPCION_ID).subscribe();
    expect(http.patch).toHaveBeenCalledWith(
      `${API_CONFIG.BASE_URL}/recepciones/${RECEPCION_ID}/finalizar`,
      {},
      expect.objectContaining({ context: expect.anything() }),
    );
  });

  it('usa los endpoints anidados de detalles', () => {
    service.getDetalles(RECEPCION_ID).subscribe();
    expect(http.get).toHaveBeenCalledWith(
      `${API_CONFIG.BASE_URL}/recepciones/${RECEPCION_ID}/detalles`,
      expect.objectContaining({ context: expect.anything() }),
    );
  });
});
