import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Maestros } from './maestros';
import { SessionService } from '../../../../core/auth/session.service';
import { provideRouter } from '@angular/router';

describe('Maestros', () => {
  let component: Maestros;
  let fixture: ComponentFixture<Maestros>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Maestros],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Maestros);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('el botón atrás vuelve al inicio y no a administración', () => {
    const volver = fixture.nativeElement.querySelector(
      'a[aria-label="Volver al inicio"]',
    ) as HTMLAnchorElement;
    expect(volver).toBeTruthy();
    expect(volver.getAttribute('href')).toBe('/home');
  });

  it('muestra solamente los maestros autorizados', () => {
    const session = TestBed.inject(SessionService);
    session.setPermissions([
      { nombre: 'Productos.Ver' },
      { nombre: 'Bodegas.Ver' },
    ] as any);
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent;
    expect(texto).toContain('Productos');
    expect(texto).toContain('Bodegas');
    expect(texto).not.toContain('Terceros');
    expect(texto).not.toContain('Vehículos');
    expect(texto).not.toContain('Categorías de productos');
    expect(texto).not.toContain('Materias primas');
  });

  it('acepta el permiso propio de terceros o el permiso heredado de proveedores', () => {
    const session = TestBed.inject(SessionService);
    session.setPermissions([{ nombre: 'Terceros.Ver' }] as any);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Terceros');
  });
});
