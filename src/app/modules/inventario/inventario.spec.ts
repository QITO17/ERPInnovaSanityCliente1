import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { SessionService } from '../../core/auth/session.service';
import { Inventario } from './inventario';
import { InventarioService } from './inventario.service';

describe('Actualización de captura de inventario', () => {
  it('envía el filtro MP/PT a los informes y lo omite al consultar el Kardex', () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: MatDialog, useValue: {} },
        { provide: InventarioService, useValue: {} },
        { provide: SessionService, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(Inventario);
    const component = fixture.componentInstance;
    component.filtros.controls.tipoProducto.setValue('PT');
    component.vista.set('informes');
    expect(component.filtrosActuales().tipoProducto).toBe('PT');
    expect(component.informeColumnas().some(([campo]) => campo === 'movimientosSinSentido')).toBe(
      false,
    );
    component.vista.set('kardex');
    expect(component.filtrosActuales().tipoProducto).toBeUndefined();
  });

  it('al crear un conteo desplaza la vista y lleva el foco al formulario recién renderizado', async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: MatDialog, useValue: {} },
        {
          provide: InventarioService,
          useValue: {
            catalogos: () =>
              of({ data: { productos: [], bodegas: [], unidades: [], categorias: [] } }),
            existencias: () => of({ data: { filas: [], total: 0 } }),
          },
        },
        { provide: SessionService, useValue: { hasPermission: () => true } },
      ],
    });
    const scroll = vi.fn();
    const anterior = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scroll,
    });
    try {
      TestBed.overrideComponent(Inventario, {
        set: {
          imports: [],
          template: `
        @if (editorConteo()) { <section #formularioConteo tabindex="-1">Conteo físico</section> }
      `,
        },
      });
      const fixture = TestBed.createComponent(Inventario);
      fixture.detectChanges();
      fixture.componentInstance.nuevoConteo();
      await fixture.whenStable();
      expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
      expect(document.activeElement?.textContent).toBe('Conteo físico');
    } finally {
      if (anterior) Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', anterior);
      else delete (HTMLElement.prototype as unknown as { scrollIntoView?: unknown }).scrollIntoView;
    }
  });
  it('muestra la nueva línea al recibirla del diálogo, sin esperar otra interacción', async () => {
    const catalogos = {
      productos: [{ id: 'producto-1', nombre: 'Pollo', unidadMedidaId: 'kg' }],
      bodegas: [],
      unidades: [],
      categorias: [],
    };
    TestBed.configureTestingModule({
      imports: [Inventario],
      providers: [
        { provide: MatDialog, useValue: {} },
        {
          provide: InventarioService,
          useValue: {
            catalogos: () => of({ data: catalogos }),
            existencias: () => of({ data: { filas: [], total: 0 } }),
          },
        },
        { provide: SessionService, useValue: { hasPermission: () => true } },
      ],
    });
    TestBed.overrideComponent(Inventario, {
      set: {
        imports: [],
        template: `
      @for (d of detallesConteo.controls; track d) {
        <div class="linea">{{ d.value.productoId }}: {{ d.value.cantidadContada }}</div>
      }
    `,
      },
    });
    const fixture = TestBed.createComponent(Inventario);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    expect(
      component.capturar('conteos', {
        productoId: 'producto-1',
        unidadMedidaId: 'kg',
        unidad: 'Kilogramo',
        lote: null,
        fechaVencimiento: null,
        fechaVencimientoOriginal: null,
        disponible: '10.500',
        cantidad: '12.500',
        bodegaDestinoId: '',
      }),
    ).toBeNull();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.linea')?.textContent).toContain(
      'producto-1: 12.5',
    );
  });
});
