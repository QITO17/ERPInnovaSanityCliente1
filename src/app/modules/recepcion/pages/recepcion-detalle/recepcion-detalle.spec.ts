import { FormBuilder } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of } from 'rxjs';
import Swal from 'sweetalert2';

import { SessionService } from '../../../../core/auth/session.service';
import { Recepcion, RecepcionVehiculo, TemperaturaRecepcion, VerificacionLimpiezaRecepcion } from '../../models/recepcion.model';
import { RecepcionService } from '../../services/recepcion';
import { BodegaService } from '../../../maestros/pages/bodegas/services/bodega';
import { CategoriaProductoService } from '../../../maestros/pages/categoria-productos/services/categoria-producto';
import { LugarAreaService } from '../../../maestros/pages/lugar-area/services/lugar-area';
import { RecepcionDetalle } from './recepcion-detalle';

const RECEPCION_ID = '44444444-4444-4444-8444-444444444444';
const PROVEEDOR_ID = '11111111-1111-4111-8111-111111111111';
const PRODUCTO_ID = '22222222-2222-4222-8222-222222222222';
const OTRO_PRODUCTO_ID = '22222222-2222-4222-8222-222222222223';
const UNIDAD_ID = '33333333-3333-4333-8333-333333333333';
const VEHICULO_ID = '55555555-5555-4555-8555-555555555555';
const BODEGA_ID = '55555555-5555-4555-8555-555555555556';

function api<T>(data: T, message = 'OK') {
  return { success: true, message, data };
}

function recepcionBase(overrides: Partial<Recepcion> = {}): Recepcion {
  return {
    id: RECEPCION_ID,
    numero: 'REC-50001',
    tipoRecepcion: 'FORANEO',
    fechaRecepcion: '2026-08-31',
    proveedorId: PROVEEDOR_ID,
    bodegaId: BODEGA_ID,
    estado: 'EN_PROCESO',
    observaciones: null,
    createdAt: '2026-08-31T08:00:00.000Z',
    updatedAt: '2026-08-31T08:00:00.000Z',
    proveedor: { id: PROVEEDOR_ID, razonSocial: 'Proveedor', numeroDocumento: '900' },
    detalles: [
      {
        id: '66666666-6666-4666-8666-666666666666',
        recepcionId: RECEPCION_ID,
        productoId: PRODUCTO_ID,
        unidadMedidaId: UNIDAD_ID,
        cantidadSolicitada: 50,
        cantidadRecibida: 48.5,
        fechaVencimiento: '2026-12-31',
        loteProveedor: 'PROV-001',
        producto: { id: PRODUCTO_ID, codigo: 'P1', nombre: 'Producto 1' },
        unidadMedida: { id: UNIDAD_ID, codigo: 'KG', nombre: 'Kilogramo', simbolo: 'kg' },
      },
    ],
    vehiculos: [],
    temperaturas: [],
    verificacion: null,
    condicionAmbiental: null,
    verificacionLimpieza: null,
    ...overrides,
  };
}

describe('RecepcionDetalle', () => {
  let service: Record<string, ReturnType<typeof vi.fn>>;
  let session: { hasPermission: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    const base = recepcionBase();
    service = {
      getById: vi.fn(() => of(api(base))),
      getProveedores: vi.fn(() => of(api([{ id: PROVEEDOR_ID, tipoDocumento: 'NIT', numeroDocumento: '900', razonSocial: 'Proveedor', estado: true }]))),
      getProductos: vi.fn(() => of(api([
        { id: PRODUCTO_ID, codigo: 'P1', nombre: 'Producto 1', categoriaProductoId: 'c1', unidadMedidaId: UNIDAD_ID, estado: true },
        { id: OTRO_PRODUCTO_ID, codigo: 'P2', nombre: 'Producto 2', categoriaProductoId: 'c1', unidadMedidaId: UNIDAD_ID, estado: true },
      ]))),
      getUnidadesMedida: vi.fn(() => of(api([{ id: UNIDAD_ID, codigo: 'KG', nombre: 'Kilogramo', simbolo: 'kg', estado: true }]))),
      getVehiculosCatalogo: vi.fn(() => of(api([{ id: VEHICULO_ID, codigo: 'V1', placa: 'ABC123', tipoVehiculo: 'FURGON', proveedorId: PROVEEDOR_ID, estado: true }]))),
      createVehiculo: vi.fn((_id: string, payload: object) => of(api({ id: 'vrel', recepcionId: RECEPCION_ID, ...payload } as RecepcionVehiculo))),
      updateVehiculo: vi.fn((_rid: string, id: string, payload: object) => of(api({ id, recepcionId: RECEPCION_ID, ...payload } as RecepcionVehiculo))),
      deleteVehiculo: vi.fn(() => of(api(null))),
      createTemperatura: vi.fn((_id: string, payload: object) => of(api({ id: 'temp1', recepcionId: RECEPCION_ID, ...payload } as TemperaturaRecepcion))),
      updateTemperatura: vi.fn((_rid: string, id: string, payload: object) => of(api({ id, recepcionId: RECEPCION_ID, ...payload } as TemperaturaRecepcion))),
      deleteTemperatura: vi.fn(() => of(api(null))),
      createVerificacionLimpieza: vi.fn((_id: string, payload: object) => of(api({ id: 'limp1', recepcionId: RECEPCION_ID, ...payload } as VerificacionLimpiezaRecepcion))),
      updateVerificacionLimpieza: vi.fn((_id: string, payload: object) => of(api({ id: 'limp1', recepcionId: RECEPCION_ID, ...payload } as VerificacionLimpiezaRecepcion))),
      createDetalle: vi.fn(),
      updateDetalle: vi.fn(),
      deleteDetalle: vi.fn(() => of(api(null))),
      update: vi.fn(),
      createVerificacion: vi.fn(),
      updateVerificacion: vi.fn(),
      createCondicionAmbiental: vi.fn(),
      updateCondicionAmbiental: vi.fn(),
      finalizar: vi.fn(() => of(api({ ...base, estado: 'TERMINADA' as const }, 'Recepcion terminada'))),
    };
    session = { hasPermission: vi.fn(() => true) };

    TestBed.configureTestingModule({
      providers: [
        FormBuilder,
        { provide: RecepcionService, useValue: service },
        { provide: BodegaService, useValue: { getAll: vi.fn(() => of(api([{ id: BODEGA_ID, codigo: 'B1', nombre: 'Principal', estado: true }]))) } },
        { provide: LugarAreaService, useValue: { getAll: vi.fn(() => of(api([]))) } },
        { provide: CategoriaProductoService, useValue: { getAll: vi.fn(() => of(api([{ id: 'c1', codigo: 'CAT', nombre: 'Lácteos', estado: true, clasificacionMp: 'PERECEDERA' }]))) } },
        { provide: SessionService, useValue: session },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: RECEPCION_ID }) } },
        },
        { provide: Router, useValue: { navigate: vi.fn(() => Promise.resolve(true)) } },
      ],
    });

    vi.spyOn(Swal, 'fire').mockResolvedValue({ isConfirmed: true, isDenied: false, isDismissed: false, value: undefined });
  });

  afterEach(() => vi.restoreAllMocks());

  function crear(overrides: Partial<Recepcion> = {}): RecepcionDetalle {
    const data = recepcionBase(overrides);
    service['getById'].mockReturnValue(of(api(data)));
    const component = TestBed.runInInjectionContext(() => new RecepcionDetalle());
    component.ngOnInit();
    return component;
  }

  it('10. agrega vehículo mostrando catálogo y enviando vehiculoId', () => {
    const component = crear();
    component.agregarVehiculo();
    const form = component.vehiculos.at(0);
    form.patchValue({ vehiculoId: VEHICULO_ID, temperatura: 4.5, precinto: 'PRE-001', guiaTransporte: 'GT-001', hora: '08:30', vehiculoConductorOk: true });

    component.guardarVehiculo(0);

    expect(service['createVehiculo']).toHaveBeenCalledWith(
      RECEPCION_ID,
      expect.objectContaining({ vehiculoId: VEHICULO_ID, hora: '08:30' }),
    );
  });

  it('11. agrega temperatura con condición térmica válida', () => {
    const component = crear();
    component.agregarTemperatura();
    const form = component.temperaturas.at(0);
    form.patchValue({ productoId: PRODUCTO_ID, condicionTermica: 'REFRIGERADO', temperatura: 4.5, hora: '08:30' });

    component.guardarTemperatura(0);

    expect(service['createTemperatura']).toHaveBeenCalledWith(
      RECEPCION_ID,
      expect.objectContaining({ productoId: PRODUCTO_ID, condicionTermica: 'REFRIGERADO', temperatura: 4.5 }),
    );
  });

  it('12. rechaza en frontend un producto de temperatura que no pertenece a la recepción', () => {
    const component = crear();
    component.agregarTemperatura();
    const control = component.temperaturas.at(0).controls.productoId;
    control.setValue(OTRO_PRODUCTO_ID);
    control.updateValueAndValidity();

    expect(control.errors?.['catalogSelection']).toBe(true);
  });

  it('13. guarda verificación de limpieza únicamente para foráneo', () => {
    const component = crear();
    component.limpiezaForm.patchValue({ plataformaOk: true, termometroOk: true, pistolaAspersionOk: true, presion: 'Lectura registrada' });

    component.guardarLimpieza();

    expect(service['createVerificacionLimpieza']).toHaveBeenCalledWith(
      RECEPCION_ID,
      expect.objectContaining({ plataformaOk: true, presion: 'Lectura registrada' }),
    );
  });

  it('14. finaliza y solo cambia a TERMINADA después de recargar el backend', async () => {
    const component = crear();
    const terminada = recepcionBase({ estado: 'TERMINADA' });
    service['getById'].mockReturnValue(of(api(terminada)));

    component.finalizar();
    await Promise.resolve();
    await Promise.resolve();

    expect(service['finalizar']).toHaveBeenCalledWith(RECEPCION_ID);
    expect(component.recepcion()?.estado).toBe('TERMINADA');
  });

  it('15. deshabilita todos los formularios cuando la recepción está terminada', () => {
    const component = crear({ estado: 'TERMINADA' });

    expect(component.soloLectura).toBe(true);
    expect(component.resumenForm.disabled).toBe(true);
    expect(component.detalles.disabled).toBe(true);
    expect(component.vehiculos.disabled).toBe(true);
    expect(component.temperaturas.disabled).toBe(true);
    expect(component.verificacionForm.disabled).toBe(true);
    expect(component.condicionAmbientalForm.disabled).toBe(true);
    expect(component.limpiezaForm.disabled).toBe(true);
  });

  it('16. soporta recepción histórica con tipoRecepcion null y la deja en solo lectura', () => {
    const component = crear({ tipoRecepcion: null as unknown as Recepcion['tipoRecepcion'] });

    expect(component.obtenerTipoTexto()).toBe('Sin clasificar');
    expect(component.esHistoricaSinClasificar).toBe(true);
    expect(component.soloLectura).toBe(true);
    expect(component.resumenForm.disabled).toBe(true);
  });
});
