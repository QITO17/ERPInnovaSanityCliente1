import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

import { RecepcionService } from '../../../../services/recepcion';
import { BodegaService } from '../../../../../maestros/pages/bodegas/services/bodega';
import { CategoriaProductoService } from '../../../../../maestros/pages/categoria-productos/services/categoria-producto';
import { LugarAreaService } from '../../../../../maestros/pages/lugar-area/services/lugar-area';
import { RecepcionFormDialog } from './recepcion-form-dialog';

const PROVEEDOR_ID = '11111111-1111-4111-8111-111111111111';
const PRODUCTO_ID = '22222222-2222-4222-8222-222222222222';
const PRODUCTO_2_ID = '22222222-2222-4222-8222-222222222223';
const UNIDAD_ID = '33333333-3333-4333-8333-333333333333';
const RECEPCION_ID = '44444444-4444-4444-8444-444444444444';
const BODEGA_ID = '44444444-4444-4444-8444-444444444445';

function api<T>(data: T) {
  return { success: true, message: 'OK', data };
}

describe('RecepcionFormDialog', () => {
  let component: RecepcionFormDialog;
  let service: {
    getProveedores: ReturnType<typeof vi.fn>;
    getProductos: ReturnType<typeof vi.fn>;
    getUnidadesMedida: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
  };
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    service = {
      getProveedores: vi.fn(() => of(api([{ id: PROVEEDOR_ID, tipoDocumento: 'NIT', numeroDocumento: '900', razonSocial: 'Proveedor', estado: true }]))),
      getProductos: vi.fn(() => of(api([
        { id: PRODUCTO_ID, codigo: 'P1', nombre: 'Producto 1', categoriaProductoId: 'c1', unidadMedidaId: UNIDAD_ID, estado: true },
        { id: PRODUCTO_2_ID, codigo: 'P2', nombre: 'Producto 2', categoriaProductoId: 'c1', unidadMedidaId: UNIDAD_ID, estado: true },
      ]))),
      getUnidadesMedida: vi.fn(() => of(api([{ id: UNIDAD_ID, codigo: 'KG', nombre: 'Kilogramo', simbolo: 'kg', estado: true }]))),
      create: vi.fn(() => of(api({
        id: RECEPCION_ID,
        numero: 'REC-50001',
        tipoRecepcion: 'MATERIA_PRIMA',
        fechaRecepcion: '2026-08-31',
        proveedorId: PROVEEDOR_ID,
        bodegaId: BODEGA_ID,
        estado: 'EN_PROCESO',
      }))),
    };
    dialogRef = { close: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        FormBuilder,
        { provide: RecepcionService, useValue: service },
        { provide: BodegaService, useValue: { getAll: vi.fn(() => of(api([{ id: BODEGA_ID, codigo: 'B1', nombre: 'Principal', estado: true }]))) } },
        { provide: LugarAreaService, useValue: { getAll: vi.fn(() => of(api([]))) } },
        { provide: CategoriaProductoService, useValue: { getAll: vi.fn(() => of(api([{ id: 'c1', codigo: 'CAT', nombre: 'Lácteos', estado: true, clasificacionMp: 'PERECEDERA' }]))) } },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    });

    vi.spyOn(Swal, 'fire').mockResolvedValue({ isConfirmed: true, isDenied: false, isDismissed: false, value: undefined });
    component = TestBed.runInInjectionContext(() => new RecepcionFormDialog());
    component.ngOnInit();
  });

  afterEach(() => vi.restoreAllMocks());

  function completarMateriaPrima(): void {
    component.form.patchValue({
      tipoRecepcion: 'MATERIA_PRIMA',
      fechaRecepcion: '2026-08-31',
      proveedorId: PROVEEDOR_ID,
      bodegaId: BODEGA_ID,
      observaciones: 'Sin novedades',
    });
    component.detalles.at(0).patchValue({
      productoId: PRODUCTO_ID,
      unidadMedidaId: UNIDAD_ID,
      cantidadSolicitada: 50,
      cantidadRecibida: 48.5,
      fechaVencimiento: '2026-12-31',
      loteProveedor: 'MP-001',
    });
  }

  function completarForaneo(): void {
    component.form.patchValue({
      tipoRecepcion: 'FORANEO',
      fechaRecepcion: '2026-08-31',
      proveedorId: PROVEEDOR_ID,
      bodegaId: BODEGA_ID,
    });
    component.detalles.at(0).patchValue({
      productoId: PRODUCTO_ID,
      unidadMedidaId: UNIDAD_ID,
      cantidadSolicitada: 50,
      cantidadRecibida: 48.5,
      fechaVencimiento: '2026-12-31',
      loteProveedor: 'PROV-001',
    });
  }

  it('1. crea materia prima válida con el contrato nuevo', () => {
    completarMateriaPrima();
    expect(component.form.valid).toBe(true);

    component.guardar();

    expect(service.create).toHaveBeenCalledTimes(1);
    const payload = service.create.mock.calls[0][0];
    expect(payload.tipoRecepcion).toBe('MATERIA_PRIMA');
    expect(payload.detalles[0].cantidadRecibida).toBe(48.5);
    expect(payload.detalles[0].loteProveedor).toBe('MP-001');
    expect('numero' in payload).toBe(false);
    expect('estado' in payload).toBe(false);
    expect('lote' in payload).toBe(false);
  });

  it('2. crea foráneo válido con lote por producto', () => {
    completarForaneo();
    expect(component.form.valid).toBe(true);
    const payload = component.construirPayload();
    expect(payload.tipoRecepcion).toBe('FORANEO');
    expect('lote' in payload).toBe(false);
    expect(payload.detalles[0].loteProveedor).toBe('PROV-001');
  });

  it('3. invalida materia prima sin lote por producto', () => {
    completarMateriaPrima();
    component.detalles.at(0).controls.loteProveedor.setValue('');
    expect(component.detalles.at(0).controls.loteProveedor.invalid).toBe(true);
  });

  it('4. invalida foráneo sin lote del proveedor', () => {
    completarForaneo();
    component.detalles.at(0).controls.loteProveedor.setValue('');
    expect(component.detalles.at(0).controls.loteProveedor.invalid).toBe(true);
  });

  it('5. invalida una recepción sin detalles', () => {
    completarMateriaPrima();
    component.detalles.clear();
    component.detalles.updateValueAndValidity();
    expect(component.detalles.invalid).toBe(true);
  });

  it('6. invalida cantidad recibida en cero', () => {
    completarMateriaPrima();
    component.detalles.at(0).controls.cantidadRecibida.setValue(0);
    expect(component.detalles.at(0).controls.cantidadRecibida.invalid).toBe(true);
  });

  it('7. invalida un UUID/identificador que no fue seleccionado del catálogo', () => {
    completarMateriaPrima();
    component.detalles.at(0).controls.productoId.setValue('no-pertenece-al-catalogo');
    expect(component.detalles.at(0).controls.productoId.errors?.['catalogSelection']).toBe(true);
  });

  it('8. excluye del payload los campos ocultos según tipo', () => {
    completarMateriaPrima();
    let payload = component.construirPayload();
    expect('lote' in payload).toBe(false);
    expect('condicionAmbiental' in payload).toBe(false);
    expect(payload.detalles[0].loteProveedor).toBe('MP-001');
    expect('aparienciaColorTextura' in (payload.verificacion ?? {})).toBe(false);

    completarForaneo();
    payload = component.construirPayload();
    expect('lote' in payload.detalles[0]).toBe(false);
    expect(payload.condicionAmbiental).toBeDefined();
    expect(payload.verificacion?.aparienciaColorTextura).toBe(false);
  });

  it('muestra la clasificación desde el catálogo y no la envía', () => {
    completarMateriaPrima();
    const producto = component.productos[0];
    expect(component.obtenerClasificacionProducto(producto)).toBe('MP Perecedera');
    expect('clasificacionMp' in component.construirPayload().detalles[0]).toBe(false);
  });

  it('muestra MP No perecedera y No aplica según la categoría', () => {
    const producto = component.productos[0];
    component.categorias[0].clasificacionMp = 'NO_PERECEDERA';
    expect(component.obtenerClasificacionProducto(producto)).toBe('MP No perecedera');
    component.categorias[0].clasificacionMp = null;
    expect(component.obtenerClasificacionProducto(producto)).toBe('No aplica');
  });

  it('invalida una recepción sin bodega', () => {
    completarMateriaPrima();
    component.form.controls.bodegaId.setValue('');
    expect(component.form.invalid).toBe(true);
  });

  it('9. asocia un error 422 con path al control correspondiente', () => {
    completarMateriaPrima();
    service.create.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({
        status: 422,
        error: {
          success: false,
          message: 'Errores de validación',
          errors: [{ path: 'detalles[0].cantidadRecibida', msg: 'La cantidad recibida debe ser mayor que cero' }],
        },
      })),
    );

    component.guardar();

    expect(component.detalles.at(0).controls.cantidadRecibida.errors?.['server']).toBe(
      'La cantidad recibida debe ser mayor que cero',
    );
  });
});
