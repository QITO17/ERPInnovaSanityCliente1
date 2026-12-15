import { TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { Router } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { SessionService } from '../../core/auth/session.service';
import { OrdenesProduccionComponent } from './pages/ordenes-produccion/ordenes-produccion.component';
import { ControlProduccionComponent } from './pages/control-produccion/control-produccion.component';
import { OrdenesProduccionService } from './services/ordenes-produccion.service';
import { ControlProduccionService } from './services/control-produccion.service';
import { BodegaFormDialogComponent } from '../maestros/pages/bodegas/components/bodega-form-dialog/bodega-form-dialog';
import { BodegaService } from '../maestros/pages/bodegas/services/bodega';
import { tipoDcto } from '../inventario/inventario.utils';
import { AppHeader } from '../../layouts/components/app-header/app-header';
import { AppFooter } from '../../layouts/components/app-footer/app-footer';
import { SolicitudesMpComponent } from './components/solicitudes-mp/solicitudes-mp.component';

const { fire } = vi.hoisted(() => ({ fire: vi.fn() }));
vi.mock('sweetalert2', () => ({ default: { fire, mixin: () => ({ fire }) } }));

describe('Operación de inventarios sin creación de órdenes', () => {
  it.each(['OP', 'OS'] as const)('puede confirmar la salida de %s sin crear, editar o eliminar la orden', async tipoOrden => {
    fire.mockReset().mockResolvedValue({ isConfirmed: true });
    const permisos = ['Inventario.Ver', 'produccion.ver', 'produccion.confirmar_salida_mp', 'produccion.cambiar_bodega_destino'];
    const producto = {
      id: 'p', codigo: 'P01', nombre: 'Producto', tipoProducto: tipoOrden === 'OS' ? 'SE' : 'PT',
      unidadMedida: { id: 'kg', nombre: 'Kilogramo', simbolo: 'kg' },
    };
    const orden = {
      id: 'orden', numero: `${tipoOrden}-1`, tipoOrden, estado: 'SIMULADA', fecha: '2026-12-14',
      detalles: [{ productoTerminado: producto, productoTerminadoId: 'p', cantidad: 2 }],
    };
    const api = {
      catalogos: vi.fn(() => of({ data: [producto] })), listar: vi.fn(() => of({ data: [orden] })),
      obtener: vi.fn(() => of({ data: orden })), crear: vi.fn(), actualizar: vi.fn(), eliminar: vi.fn(), simular: vi.fn(),
      confirmarSalidaMp: vi.fn(() => of({ data: { ...orden, estado: 'LISTA_PRODUCCION', movimientosSalida: [{ numeroDocumento: 'SA-1' }] } })),
    };
    TestBed.configureTestingModule({ providers: [
      { provide: SessionService, useValue: { hasPermission: (p: string) => permisos.includes(p) } },
      { provide: OrdenesProduccionService, useValue: api },
    ] });
    TestBed.overrideComponent(OrdenesProduccionComponent, {
      remove: { imports: [AppHeader, AppFooter, SolicitudesMpComponent] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    const fixture = TestBed.createComponent(OrdenesProduccionComponent);
    const c = fixture.componentInstance;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.order-card')).toBeNull();
    expect(c.puedeCrear).toBe(false);
    c.abrirOrden('orden'); fixture.detectChanges();
    const botones = [...fixture.nativeElement.querySelectorAll('button')].map((b: any) => b.textContent);
    expect(botones.some((b: string) => b.includes('Confirmar salida de MP'))).toBe(true);
    expect(botones.some((b: string) => /Nueva OP|Nueva OS|Guardar borrador|Simular MP|Eliminar borrador|Cancelar OT/.test(b))).toBe(false);
    expect(c.editable).toBe(false);
    expect(fixture.nativeElement.querySelector('.quantity-field input').readOnly).toBe(true);
    c.nuevaOrden();
    expect(c.ordenActual()?.id).toBe('orden');
    await c.guardarBorrador(false); await c.simularMateriasPrimas(); await c.eliminarBorrador();
    expect(api.crear).not.toHaveBeenCalled(); expect(api.actualizar).not.toHaveBeenCalled();
    expect(api.simular).not.toHaveBeenCalled(); expect(api.eliminar).not.toHaveBeenCalled();
    await c.confirmarSalidaMp();
    expect(api.confirmarSalidaMp).toHaveBeenCalledWith('orden');
    expect(c.ordenActual()?.estado).toBe('LISTA_PRODUCCION');
    const otroTipo = tipoOrden === 'OP' ? 'OS' : 'OP';
    await c.cambiarTipoOrden(otroTipo);
    expect(c.tipoOrden()).toBe(otroTipo);
    expect(c.ordenActual()).toBeNull();
  });
});

describe('Separación de OP y OS', () => {
  const unidad = { id: 'kg', codigo: 'KG', nombre: 'Kilogramo', simbolo: 'kg' };
  const pt = {
    id: 'pt',
    codigo: 'PT01',
    nombre: 'Terminado',
    tipoProducto: 'PT' as const,
    tieneFormula: true,
    unidadMedida: unidad,
  };
  const se = { ...pt, id: 'se', codigo: 'SE01', nombre: 'Mezcla', tipoProducto: 'SE' as const };
  function preparar() {
    fire.mockReset().mockResolvedValue({ isConfirmed: true, value: '2' });
    const crear = vi.fn((body: any) =>
      of({
        data: {
          id: 'os',
          tipoOrden: body.tipoOrden,
          numero: 'OS-000001',
          estado: 'BORRADOR',
          detalles: [{ productoTerminado: se, productoTerminadoId: se.id, cantidad: 2 }],
        },
      }),
    );
    TestBed.configureTestingModule({
      providers: [
        { provide: OrdenesProduccionService, useValue: { crear, listar: () => of({ data: [] }) } },
        { provide: SessionService, useValue: { hasPermission: () => true } },
      ],
    });
    return { c: TestBed.createComponent(OrdenesProduccionComponent).componentInstance, crear };
  }
  it('separa los catálogos y envía OS al guardar un semielaborado', async () => {
    const { c, crear } = preparar();
    c.productosTerminados.set([pt, se]);
    expect(c.productosFiltrados().map((p) => p.id)).toEqual(['pt']);
    await c.cambiarTipoOrden('OS');
    expect(c.productosFiltrados().map((p) => p.id)).toEqual(['se']);
    await c.agregarProducto(pt);
    expect(c.detallesEditor()).toEqual([]);
    await c.agregarProducto(se);
    await c.guardarBorrador(false);
    expect(crear).toHaveBeenCalledWith(
      expect.objectContaining({
        tipoOrden: 'OS',
        detalles: [{ productoTerminadoId: 'se', cantidad: 2 }],
      }),
    );
  });
  it('pide confirmación antes de descartar productos sin guardar al cambiar OP/OS', async () => {
    const { c } = preparar();
    c.detallesEditor.set([{ producto: pt, cantidad: 2 }]);
    fire.mockResolvedValueOnce({ isConfirmed: false });
    await c.cambiarTipoOrden('OS');
    expect(c.tipoOrden()).toBe('OP');
    expect(c.detallesEditor()).toHaveLength(1);
    fire.mockResolvedValueOnce({ isConfirmed: true });
    await c.cambiarTipoOrden('OS');
    expect(c.tipoOrden()).toBe('OS');
    expect(c.detallesEditor()).toHaveLength(0);
  });
  it.each(['LISTA_PRODUCCION', 'EN_PRODUCCION', 'FINALIZADA'] as const)(
    'el control muestra OP y OS juntas en el estado %s',
    (estado) => {
      const listar = vi.fn((_busqueda: string, estadoOrden: string) =>
        of({
          data: [
            { id: 'op', tipoOrden: 'OP', numero: 'OP-000001' },
            { id: 'os', tipoOrden: 'OS', numero: 'OS-000001' },
          ].map((orden) => ({
            ...orden,
            estado: estadoOrden,
            fecha: '2026-11-29',
            fechaSalidaMp: '2026-11-29T10:00:00',
            usuario: { nombre: 'Operario' },
            detalles: [],
          })),
        }),
      );
      TestBed.configureTestingModule({
        providers: [
          { provide: ControlProduccionService, useValue: { listar } },
          { provide: Router, useValue: {} },
          { provide: SessionService, useValue: {} },
        ],
      });
      TestBed.overrideComponent(ControlProduccionComponent, {
        remove: { imports: [AppHeader, AppFooter] },
        add: { schemas: [NO_ERRORS_SCHEMA] },
      });
      const fixture = TestBed.createComponent(ControlProduccionComponent);
      const c = fixture.componentInstance;
      fixture.detectChanges();
      c.cambiarEstadoBandeja(estado);
      fixture.detectChanges();
      expect(listar).toHaveBeenLastCalledWith('', estado);
      const filas = [...fixture.nativeElement.querySelectorAll('.order-row')] as HTMLElement[];
      expect(filas.map((fila) => fila.querySelector('strong')?.textContent?.trim())).toEqual([
        'OP-000001', 'OS-000001',
      ]);
      expect(filas.map((fila) => fila.querySelector('.order-type')?.textContent?.trim())).toEqual([
        'OP · Productos terminados', 'OS · Semielaborados',
      ]);
      c.detalle.set({ orden: { tipoOrden: 'OS' } } as any);
      expect(c.esSemielaborado()).toBe(true);
    },
  );
  it('los destinos predeterminados de PT y SE son excluyentes y se limpian al desactivar la bodega', () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: BodegaService, useValue: {} },
        { provide: MatDialogRef, useValue: {} },
        { provide: MAT_DIALOG_DATA, useValue: null },
      ],
    });
    const c = TestBed.createComponent(BodegaFormDialogComponent).componentInstance;
    c.ngOnInit();
    c.form.controls.esBodegaPtDefault.setValue(true);
    c.form.controls.esBodegaSeDefault.setValue(true);
    expect(c.form.controls.esBodegaPtDefault.value).toBe(false);
    c.form.controls.esBodegaPtDefault.setValue(true);
    expect(c.form.controls.esBodegaSeDefault.value).toBe(false);
    c.form.controls.esBodegaSeDefault.setValue(true);
    c.form.controls.estado.setValue(false);
    expect(c.form.controls.esBodegaSeDefault.value).toBe(false);
  });
  it('identifica ES como entrada de semielaborado en los documentos de inventario', () => {
    expect(tipoDcto('ES')).toContain('Entrada de semielaborado');
  });
});
