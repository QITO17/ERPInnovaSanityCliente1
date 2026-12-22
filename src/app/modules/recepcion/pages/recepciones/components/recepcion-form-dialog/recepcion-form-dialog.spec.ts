import { FormBuilder } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';

import { BodegaService } from '../../../../../maestros/pages/bodegas/services/bodega';
import { CategoriaProductoService } from '../../../../../maestros/pages/categoria-productos/services/categoria-producto';
import { LugarAreaService } from '../../../../../maestros/pages/lugar-area/services/lugar-area';
import { RecepcionService } from '../../../../services/recepcion';
import { RecepcionFormDialog } from './recepcion-form-dialog';

const PROVEEDOR_ID = '11111111-1111-4111-8111-111111111111';
const PERECEDERO_ID = '22222222-2222-4222-8222-222222222222';
const NO_PERECEDERO_ID = '22222222-2222-4222-8222-222222222223';
const UNIDAD_ID = '33333333-3333-4333-8333-333333333333';
const BODEGA_ID = '44444444-4444-4444-8444-444444444445';
const CATEGORIA_P_ID = '55555555-5555-4555-8555-555555555551';
const CATEGORIA_NP_ID = '55555555-5555-4555-8555-555555555552';

const api = <T>(data: T) => ({ success: true, message: 'OK', data });

describe('RecepcionFormDialog', () => {
  let component: RecepcionFormDialog;
  let create: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    const unidad = {
      id: UNIDAD_ID,
      codigo: 'KG',
      nombre: 'Kilogramo',
      simbolo: 'kg',
      estado: true,
    };
    const categorias = [
      {
        id: CATEGORIA_P_ID,
        codigo: 'PER',
        nombre: 'Perecederos',
        clasificacionMp: 'PERECEDERA' as const,
        requiereLote: true,
        requiereFechaVencimiento: true,
        requiereTemperatura: true,
        estado: true,
      },
      {
        id: CATEGORIA_NP_ID,
        codigo: 'NPE',
        nombre: 'No perecederos',
        clasificacionMp: 'NO_PERECEDERA' as const,
        requiereLote: true,
        requiereFechaVencimiento: false,
        requiereTemperatura: false,
        estado: true,
      },
    ];
    const productos = [
      {
        id: PERECEDERO_ID,
        codigo: 'P1',
        nombre: 'Pollo',
        categoriaProductoId: CATEGORIA_P_ID,
        unidadMedidaId: UNIDAD_ID,
        categoriaProducto: categorias[0],
        unidadMedida: unidad,
        estado: true,
      },
      {
        id: NO_PERECEDERO_ID,
        codigo: 'P2',
        nombre: 'Caja',
        categoriaProductoId: CATEGORIA_NP_ID,
        unidadMedidaId: UNIDAD_ID,
        categoriaProducto: categorias[1],
        unidadMedida: unidad,
        estado: true,
      },
    ];
    create = vi.fn(() => of(api({ id: 'recepcion-1' })));

    TestBed.configureTestingModule({
      providers: [
        FormBuilder,
        {
          provide: RecepcionService,
          useValue: {
            getProveedores: vi.fn(() =>
              of(
                api([
                  {
                    id: PROVEEDOR_ID,
                    tipoDocumento: 'NIT',
                    numeroDocumento: '900',
                    razonSocial: 'Proveedor',
                    estado: true,
                  },
                ]),
              ),
            ),
            getProductos: vi.fn(() => of(api(productos))),
            getUnidadesMedida: vi.fn(() => of(api([unidad]))),
            create,
          },
        },
        {
          provide: BodegaService,
          useValue: {
            getForReception: vi.fn(() =>
              of(api([{ id: BODEGA_ID, codigo: 'B1', nombre: 'Principal', estado: true }])),
            ),
          },
        },
        { provide: LugarAreaService, useValue: { getForReception: vi.fn(() => of(api([]))) } },
        {
          provide: CategoriaProductoService,
          useValue: { getForReception: vi.fn(() => of(api(categorias))) },
        },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
      ],
    });

    component = TestBed.runInInjectionContext(() => new RecepcionFormDialog());
    component.ngOnInit();
    component.form.patchValue({
      fechaRecepcion: '2026-09-03',
      factura: 'FE001234',
      proveedorId: PROVEEDOR_ID,
      bodegaId: BODEGA_ID,
    });
  });

  const seleccionar = (productoId: string) => {
    const detalle = component.detalles.at(0);
    detalle.controls.productoId.setValue(productoId);
    component.onProductoSeleccionado(0);
    detalle.patchValue({
      cantidadSolicitada: 100,
      cantidadRecibida: 98,
      costoUnitario: 12500.25,
    });
    return detalle;
  };

  it('precarga y no permite escoger arbitrariamente la unidad del producto', () => {
    const detalle = seleccionar(PERECEDERO_ID);
    expect(detalle.controls.unidadMedidaId.value).toBe(UNIDAD_ID);
    expect(component.obtenerUnidadProducto(component.productoSeleccionado(0))).toContain(
      'Kilogramo',
    );
  });

  it('exige lote y vencimiento según la configuración de categoría', () => {
    const detalle = seleccionar(PERECEDERO_ID);
    expect(detalle.controls.loteProveedor.errors?.['required']).toBe(true);
    expect(detalle.controls.fechaVencimiento.errors?.['required']).toBe(true);
  });

  it('exige lote y permite vencimiento vacío cuando así lo configura la categoría', () => {
    const detalle = seleccionar(NO_PERECEDERO_ID);
    expect(detalle.controls.loteProveedor.errors?.['required']).toBe(true);
    expect(detalle.controls.fechaVencimiento.valid).toBe(true);
  });

  it('envía el contrato compuesto sin número, estado ni tipo de recepción', () => {
    const detalle = seleccionar(PERECEDERO_ID);
    detalle.patchValue({ loteProveedor: 'ABC123', fechaVencimiento: '2026-09-15' });
    const payload = component.construirPayload();
    expect(payload.factura).toBe('FE001234');
    expect(payload.detalles[0].unidadMedidaId).toBe(UNIDAD_ID);
    expect(payload.detalles[0].cantidadRecibida).toBe(98);
    expect(payload.detalles[0].costoUnitario).toBe(12500.25);
    expect('numero' in payload).toBe(false);
    expect('estado' in payload).toBe(false);
    expect('tipoRecepcion' in payload).toBe(false);
    expect('verificacion' in payload).toBe(false);
    expect('condicionAmbiental' in payload).toBe(false);
    expect('lugarAreaId' in payload).toBe(false);
    expect('lugarAreaId' in component.form.controls).toBe(false);
  });

  it('permite asignar una bodega a todos y cambiar cada producto después', () => {
    component.agregarDetalle();
    component.asignarBodegaATodos();
    expect(component.detalles.controls.every((d) => d.controls.bodegaId.value === BODEGA_ID)).toBe(
      true,
    );
    component.bodegas.push({ id: 'otra-bodega', codigo: 'B2', nombre: 'Secundaria', estado: true });
    component.detalles.at(1).controls.bodegaId.setValue('otra-bodega');
    component.form.controls.bodegaId.setValue('');
    const payload = component.construirPayload();
    expect(payload.bodegaId).toBe(null);
    expect(payload.detalles.map((d) => d.bodegaId)).toEqual([BODEGA_ID, 'otra-bodega']);
  });

  it('exige bodega por producto aunque la asignación general sea opcional', () => {
    expect(component.detalles.at(0).controls.bodegaId.hasError('required')).toBe(true);
    component.form.controls.bodegaId.setValue('');
    expect(component.form.controls.bodegaId.valid).toBe(true);
  });
});
