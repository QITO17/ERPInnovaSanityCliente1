import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';

import { SessionService } from '../../../../core/auth/session.service';
import { RecepcionService } from '../../services/recepcion';
import { Recepciones } from './recepciones';

describe('Recepciones', () => {
  it('carga el listado con GET /recepciones', () => {
    const service = {
      getAll: vi.fn(() => of({ success: true, message: 'OK', data: [] })),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: RecepcionService, useValue: service },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: SessionService, useValue: { hasPermission: vi.fn(() => true) } },
      ],
    });

    const component = TestBed.runInInjectionContext(() => new Recepciones());
    component.ngOnInit();

    expect(service.getAll).toHaveBeenCalledTimes(1);
    expect(component.recepciones()).toEqual([]);
  });
});
