import { FormBuilder } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of } from 'rxjs';
import Swal from 'sweetalert2';

import { SessionService } from '../../../../core/auth/session.service';
import { BodegaService } from '../../../maestros/pages/bodegas/services/bodega';
import { CategoriaProductoService } from '../../../maestros/pages/categoria-productos/services/categoria-producto';
import { LugarAreaService } from '../../../maestros/pages/lugar-area/services/lugar-area';
import { Recepcion } from '../../models/recepcion.model';
import { RecepcionService } from '../../services/recepcion';
import { RecepcionDetalle } from './recepcion-detalle';

const ID = '44444444-4444-4444-8444-444444444444';
const PRODUCTO_ID = '22222222-2222-4222-8222-222222222222';
const UNIDAD_ID = '33333333-3333-4333-8333-333333333333';
const CATEGORIA_ID = '55555555-5555-4555-8555-555555555555';

const categoria = {
  id: CATEGORIA_ID,
  codigo: 'CAR',
  nombre: 'MP CÁRNICAS',
  clasificacionMp: 'PERECEDERA' as const,
  requiereLote: true,
  requiereFechaVencimiento: true,
  requiereTemperatura: true,
  estado: true,
};

const producto = {
  id: PRODUCTO_ID,
  codigo: 'POLLO',
  nombre: 'Pollo',
  categoriaProductoId: CATEGORIA_ID,
  unidadMedidaId: UNIDAD_ID,
  categoriaProducto: categoria,
  estado: true,
};

const api = <T>(data: T, message = 'OK') => ({ success: true, message, data });
const recepcion = (estado: Recepcion['estado'] = 'EN_PROCESO'): Recepcion => ({
  id: ID,
  numero: 'REC-000001',
  fechaRecepcion: '2026-09-03',
  proveedorId: 'proveedor-1',
  bodegaId: 'bodega-1',
  estado,
  detalles: [
    {
      id: 'detalle-1',
      recepcionId: ID,
      bodegaId: 'bodega-1',
      productoId: PRODUCTO_ID,
      unidadMedidaId: UNIDAD_ID,
      cantidadRecibida: 98,
      loteProveedor: 'ABC123',
      fechaVencimiento: '2026-09-15',
      producto,
    },
  ],
  vehiculos: [],
  temperaturas: [],
  createdAt: '2026-09-03T08:00:00.000Z',
  updatedAt: '2026-09-03T08:00:00.000Z',
});

describe('RecepcionDetalle', () => {
  let getById: ReturnType<typeof vi.fn>;
  let finalizar: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getById = vi.fn(() => of(api(recepcion())));
    finalizar = vi.fn(() => of(api(recepcion('TERMINADA'), 'Recepción terminada')));
    TestBed.configureTestingModule({
      providers: [
        FormBuilder,
        {
          provide: RecepcionService,
          useValue: {
            getById,
            getProveedores: vi.fn(() => of(api([]))),
            getProductos: vi.fn(() => of(api([]))),
            getUnidadesMedida: vi.fn(() => of(api([]))),
            getVehiculosCatalogo: vi.fn(() => of(api([]))),
            finalizar,
          },
        },
        { provide: BodegaService, useValue: { getAll: vi.fn(() => of(api([]))) } },
        { provide: LugarAreaService, useValue: { getAll: vi.fn(() => of(api([]))) } },
        {
          provide: CategoriaProductoService,
          useValue: { getAll: vi.fn(() => of(api([categoria]))) },
        },
        { provide: SessionService, useValue: { hasPermission: vi.fn(() => true) } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: ID }) } },
        },
        { provide: Router, useValue: { navigate: vi.fn() } },
      ],
    });
    vi.spyOn(Swal, 'fire').mockResolvedValue({
      isConfirmed: true,
      isDenied: false,
      isDismissed: false,
      value: undefined,
    });
  });

  afterEach(() => vi.restoreAllMocks());

  const crear = (estado: Recepcion['estado'] = 'EN_PROCESO') => {
    getById.mockReturnValue(of(api(recepcion(estado))));
    const component = TestBed.runInInjectionContext(() => new RecepcionDetalle());
    component.ngOnInit();
    return component;
  };

  it('deja una recepción terminada completamente en sólo lectura', () => {
    const component = crear('TERMINADA');
    expect(component.soloLectura).toBe(true);
    expect(component.resumenForm.disabled).toBe(true);
    expect(component.detalles.disabled).toBe(true);
    expect(component.resultadoForm.disabled).toBe(true);
  });

  it('finaliza y recarga el estado confirmado por el backend', async () => {
    const component = crear();
    getById.mockReturnValue(of(api(recepcion('TERMINADA'))));
    component.finalizar();
    await Promise.resolve();
    await Promise.resolve();
    expect(finalizar).toHaveBeenCalledWith(ID);
    expect(component.recepcion()?.estado).toBe('TERMINADA');
  });

  it('crea automáticamente el formulario de temperatura requerido por el detalle', () => {
    const component = crear();
    expect(component.temperaturas.length).toBe(1);
    expect(component.temperaturas.at(0).controls.detalleRecepcionId.value).toBe('detalle-1');
    expect(component.temperaturas.at(0).controls.productoId.value).toBe(PRODUCTO_ID);
  });
});
