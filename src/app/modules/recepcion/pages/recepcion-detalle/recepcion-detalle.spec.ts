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
  factura: 'FE001234',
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
  let permisos: Set<string>;

  it('aprobar novedades requiere permiso propio y no concede edición de la recepción', () => {
    const component = TestBed.runInInjectionContext(() => new RecepcionDetalle());
    component.recepcion.set(recepcion());
    expect(component.puedeAprobarInconsistencias).toBe(false);
    permisos.clear();
    permisos.add('Recepcion.Ver');
    permisos.add('Recepcion.AprobarInconsistencias');
    expect(component.puedeAprobarInconsistencias).toBe(true);
    expect(component.puedeEditar).toBe(false);
    component.recepcion.set(recepcion('TERMINADA'));
    expect(component.puedeAprobarInconsistencias).toBe(false);
  });

  beforeEach(() => {
    getById = vi.fn(() => of(api(recepcion())));
    finalizar = vi.fn(() => of(api(recepcion('TERMINADA'), 'Recepción terminada')));
    permisos = new Set([
      'Recepcion.Ver',
      'Recepcion.Crear',
      'Recepcion.Editar',
      'Recepcion.Eliminar',
    ]);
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
        { provide: BodegaService, useValue: { getForReception: vi.fn(() => of(api([]))) } },
        { provide: LugarAreaService, useValue: { getForReception: vi.fn(() => of(api([]))) } },
        {
          provide: CategoriaProductoService,
          useValue: { getForReception: vi.fn(() => of(api([categoria]))) },
        },
        {
          provide: SessionService,
          useValue: {
            hasPermission: vi.fn((permiso: string) => permisos.has(permiso)),
            hasAnyPermission: vi.fn((requeridos: string[]) =>
              requeridos.some((permiso) => permisos.has(permiso)),
            ),
          },
        },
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

  it('protege el producto y la medición revisados por Calidad sin bloquear los demás controles', () => {
    const registro = recepcion();
    registro.accionesMejora = [
      {
        id: 'a1',
        recepcionId: ID,
        origen: 'TEMPERATURA',
        detalleRecepcionId: 'detalle-1',
        control: 'temperatura:detalle-1',
        afectacion: 'PRODUCTO',
        observacion: 'Fuera de rango',
        estado: 'GESTIONADA',
        decision: 'RECIBIR',
      },
    ];
    getById.mockReturnValue(of(api(registro)));
    const component = TestBed.runInInjectionContext(() => new RecepcionDetalle());
    component.ngOnInit();
    expect(component.detalles.at(0).disabled).toBe(true);
    expect(component.temperaturas.at(0).disabled).toBe(true);
    expect(component.resumenForm.enabled).toBe(true);
    component.editarDetalle(0);
    expect(component.detalleEnEdicion()).toBeNull();
  });

  it('permite consultar con Recepcion.Ver sin habilitar edición ni eliminación', () => {
    permisos = new Set(['Recepcion.Ver']);
    const component = crear();

    expect(component.soloLectura).toBe(true);
    expect(component.puedeEditar).toBe(false);
    expect(component.puedeEliminar).toBe(false);
    expect(component.resumenForm.disabled).toBe(true);
    expect(component.detalles.disabled).toBe(true);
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

  it('busca una placa sin distinguir mayúsculas y carga todos los datos del vehículo', async () => {
    const component = crear();
    component.vehiculosCatalogo = [
      {
        id: 'vehiculo-1',
        codigo: 'V1',
        placa: 'ABC123',
        tipoVehiculo: 'Furgón',
        marca: 'Marca',
        modelo: '2024',
        estado: true,
        proveedorId: 'otro-proveedor',
      },
    ];
    component.agregarVehiculo();
    const form = component.vehiculos.at(0);
    form.controls.placa.setValue(' abc123 ');
    expect(await component.buscarVehiculo(form)).toBe(true);
    expect(form.getRawValue()).toMatchObject({
      modo: 'REGISTRADO',
      vehiculoId: 'vehiculo-1',
      placa: 'ABC123',
      tipoVehiculo: 'Furgón',
      marca: 'Marca',
      modelo: '2024',
    });
    expect(form.valid).toBe(true);
    expect(Swal.fire).not.toHaveBeenCalled();
    form.controls.placa.setValue('DEF456');
    component.placaModificada(form);
    expect(form.controls.vehiculoId.value).toBe('');
    expect(form.controls.marca.value).toBe('');
  });

  it('pregunta si se debe guardar una placa nueva en el maestro', async () => {
    const component = crear();
    component.agregarVehiculo();
    const form = component.vehiculos.at(0);
    form.controls.placa.setValue('DEF456');
    expect(await component.buscarVehiculo(form)).toBe(true);
    expect(form.controls.guardarEnMaestro.value).toBe(true);
    expect(form.controls.modo.value).toBe('OCASIONAL');
    await component.buscarVehiculo(form);
    expect(Swal.fire).toHaveBeenCalledTimes(1);
  });

  it('permite usar una placa nueva como ocasional y respeta cancelar la búsqueda', async () => {
    const component = crear();
    component.agregarVehiculo();
    const form = component.vehiculos.at(0);
    form.controls.placa.setValue('DEF456');
    vi.mocked(Swal.fire).mockResolvedValueOnce({
      isConfirmed: false,
      isDenied: true,
      isDismissed: false,
    });
    expect(await component.buscarVehiculo(form)).toBe(true);
    expect(form.controls.guardarEnMaestro.value).toBe(false);
    form.controls.placa.setValue('XYZ987');
    component.placaModificada(form);
    vi.mocked(Swal.fire).mockResolvedValueOnce({
      isConfirmed: false,
      isDenied: false,
      isDismissed: true,
    });
    expect(await component.buscarVehiculo(form)).toBe(false);
  });

  it('impide seleccionar una placa inactiva', async () => {
    const component = crear();
    component.vehiculosCatalogo = [
      {
        id: 'vehiculo-1',
        codigo: 'V1',
        placa: 'ABC123',
        tipoVehiculo: 'Furgón',
        estado: false,
        proveedorId: 'proveedor-1',
      },
    ];
    component.agregarVehiculo();
    const form = component.vehiculos.at(0);
    form.controls.placa.setValue('ABC123');
    expect(await component.buscarVehiculo(form)).toBe(false);
    expect(form.controls.vehiculoId.value).toBe('');
  });

  it('guarda el vehículo nuevo y permite volver a buscarlo sin recargar la página', async () => {
    const component = crear();
    const createVehiculo = vi.fn(() =>
      of(
        api({
          id: 'registro-1',
          recepcionId: ID,
          vehiculoId: 'vehiculo-nuevo',
          placaSnapshot: 'DEF456',
          tipoVehiculoSnapshot: 'Furgón',
          vehiculo: { id: 'vehiculo-nuevo', codigo: 'V2' },
        }),
      ),
    );
    Object.assign(TestBed.inject(RecepcionService), { createVehiculo });
    component.agregarVehiculo();
    component.vehiculos.at(0).patchValue({ placa: 'DEF456', tipoVehiculo: 'Furgón' });
    await component.guardarVehiculo(0);
    expect(createVehiculo).toHaveBeenCalledWith(
      ID,
      expect.objectContaining({
        placa: 'DEF456',
        guardarEnMaestro: true,
      }),
    );
    expect(component.vehiculosCatalogo.some((v) => v.id === 'vehiculo-nuevo')).toBe(true);
    component.agregarVehiculo();
    const nuevo = component.vehiculos.at(0);
    nuevo.controls.placa.setValue('DEF456');
    expect(await component.buscarVehiculo(nuevo)).toBe(true);
    expect(nuevo.controls.vehiculoId.value).toBe('vehiculo-nuevo');
  });
});
