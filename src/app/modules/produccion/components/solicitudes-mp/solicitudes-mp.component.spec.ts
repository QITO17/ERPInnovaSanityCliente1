import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { SessionService } from '../../../../core/auth/session.service';
import { SolicitudesMpService } from '../../services/solicitudes-mp.service';
import { SolicitudesMpComponent } from './solicitudes-mp.component';
import { LoteSolicitudMp, SolicitudMp } from '../../models/solicitud-mp.model';

const { fire } = vi.hoisted(() => ({ fire: vi.fn() }));
vi.mock('sweetalert2', () => ({ default: { mixin: () => ({ fire }) } }));

describe('Solicitudes adicionales y devoluciones de MP', () => {
  const lote: LoteSolicitudMp = {
    productoId: 'p',
    producto: 'Pollo',
    productoCodigo: 'MP01',
    lote: 'L1',
    fechaVencimiento: '2027-01-01',
    unidadMedidaId: 'kg',
    unidad: 'kg',
    disponible: 5,
    bodegaOrigenId: 'mp',
    bodegaOrigen: 'Principal',
    bodegaDestinoId: 'pep',
    bodegaDestino: 'En proceso',
  };
  function preparar(lotes = [lote], permisos?: string[]) {
    fire.mockReset().mockResolvedValue({ isConfirmed: true, value: 'Aprobado' });
    const api = {
      catalogos: vi.fn(() => of({ data: { lotes } })),
      listar: vi.fn(() => of({ data: { solicitudes: [], pendientes: 0 } })),
      crear: vi.fn(() => of({ data: {} })),
      resolver: vi.fn(() => of({ data: {} })),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: SolicitudesMpService, useValue: api },
        { provide: SessionService, useValue: { hasPermission: (p: string) => !permisos || permisos.includes(p) } },
      ],
    });
    const fixture = TestBed.createComponent(SolicitudesMpComponent);
    const c = fixture.componentInstance;
    c.ordenId = 'op1';
    c.estadoOrden = 'EN_PRODUCCION';
    return { c, api, fixture };
  }
  it('habilita la devolución pendiente de una orden finalizada sin autorizar adicionales ni resolver desde PCC', async () => {
    const { c, api, fixture } = preparar(undefined, ['produccion.ver', 'produccion.confirmar_salida_mp']);
    c.modo = 'ordenes';
    const solicitud = {
      id: 's', tipo: 'DEVOLUCION', estado: 'PENDIENTE', cantidad: 1,
      orden: { numero: 'OP-1', estado: 'FINALIZADA' }, producto: { nombre: 'Pollo' },
      unidadMedida: { simbolo: 'kg' }, bodegaOrigen: { nombre: 'PEP' }, bodegaDestino: { nombre: 'MP' },
      solicitante: { nombre: 'PCC' }, fechaSolicitud: '2026-12-14',
    } as SolicitudMp;
    c.solicitudes.set([solicitud]);
    fixture.detectChanges();
    const boton = [...fixture.nativeElement.querySelectorAll('button')].find((b: any) => b.textContent.includes('Aprobar y ejecutar')) as HTMLButtonElement;
    expect(boton.disabled).toBe(false);
    await c.resolver(solicitud, 'EJECUTAR');
    expect(fire).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        customClass: expect.objectContaining({ popup: 'solicitud-mp-resolver-dialog' }),
      }),
    );
    expect(api.resolver).toHaveBeenCalledWith('s', 'EJECUTAR', 'Aprobado');
    api.resolver.mockClear();
    await c.resolver({ ...solicitud, tipo: 'ADICIONAL' }, 'EJECUTAR');
    expect(api.resolver).not.toHaveBeenCalled();
    c.modo = 'control';
    await c.resolver(solicitud, 'EJECUTAR');
    expect(api.resolver).not.toHaveBeenCalled();
    c.modo = 'ordenes';
    expect(c.puedeEjecutar({ ...solicitud, estado: 'ATENDIDA' })).toBe(false);
    expect(c.puedeEjecutar({ ...solicitud, orden: { ...solicitud.orden, estado: 'CANCELADA' } })).toBe(false);
    expect(c.puedeEjecutar({ ...solicitud, tipo: 'ADICIONAL', orden: { ...solicitud.orden, estado: 'EN_PRODUCCION' } })).toBe(true);
    await c.resolver({ ...solicitud, tipo: 'ADICIONAL', orden: { ...solicitud.orden, estado: 'EN_PRODUCCION' } }, 'EJECUTAR');
    expect(api.resolver).toHaveBeenCalledWith('s', 'EJECUTAR', 'Aprobado');
  });
  it('buscar otro producto limpia el lote y valida el máximo y los seis decimales', async () => {
    const { c, fixture } = preparar([lote, { ...lote, productoId: 'p2', producto: 'Res' }]);
    await c.abrirSolicitud('ADICIONAL');
    c.formulario.controls.productoId.setValue('p');
    expect(c.loteElegido()?.productoId).toBe('p');
    c.formulario.patchValue({ cantidad: 6, motivo: 'Faltante' });
    expect(c.formulario.controls.cantidad.hasError('max')).toBe(true);
    c.formulario.controls.cantidad.setValue(1.1234567);
    expect(c.formulario.controls.cantidad.hasError('pattern')).toBe(true);
    c.formulario.controls.cantidad.setValue(1.25);
    expect(c.formulario.valid).toBe(true);
    c.formulario.controls.productoId.setValue('');
    expect(c.loteElegido()).toBeNull();
    expect(c.formulario.controls.cantidad.value).toBeNull();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-searchable-select input')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Guardar solicitud pendiente');
  });
  it('distingue el mismo lote en dos bodegas y conserva la ruta exacta al guardar', async () => {
    const segundo = { ...lote, bodegaOrigenId: 'mp2', bodegaOrigen: 'Secundaria' };
    const { c, api } = preparar([lote, segundo]);
    await c.abrirSolicitud('ADICIONAL');
    expect(c.loteElegido()).toBeNull();
    c.seleccionarLote(c.claveLote(segundo));
    c.formulario.patchValue({ cantidad: 2.5, motivo: ' Faltante ' });
    const evento = vi.fn();
    c.actualizada.subscribe(evento);
    await c.crear();
    expect(api.crear).toHaveBeenCalledWith(
      'op1',
      expect.objectContaining({
        bodegaOrigenId: 'mp2',
        bodegaDestinoId: 'pep',
        cantidad: 2.5,
        motivo: 'Faltante',
        idempotencia: expect.any(String),
      }),
    );
    expect(evento).toHaveBeenCalledOnce();
  });
  it('bloquea doble envío y reutiliza la clave al reintentar después de un fallo de red', async () => {
    const { c, api } = preparar();
    const pendiente = new Subject<any>();
    api.crear.mockReturnValueOnce(pendiente);
    await c.abrirSolicitud('ADICIONAL');
    c.formulario.patchValue({ cantidad: 2, motivo: 'Faltante' });
    const primero = c.crear();
    expect(c.formulario.disabled).toBe(true);
    await c.crear();
    expect(api.crear).toHaveBeenCalledOnce();
    pendiente.error({ status: 0 });
    await primero;
    expect(c.formulario.enabled).toBe(true);
    await c.crear();
    const llamadas = api.crear.mock.calls as unknown as [string, { idempotencia: string }][];
    expect(llamadas).toHaveLength(2);
    expect(llamadas[0][1].idempotencia).toBe(llamadas[1][1].idempotencia);
  });
  it('recarga un saldo obsoleto conservando cantidad y motivo para que se puedan corregir', async () => {
    const { c, api } = preparar();
    await c.abrirSolicitud('DEVOLUCION');
    c.formulario.patchValue({ cantidad: 2, motivo: 'Sobrante' });
    api.crear.mockReturnValueOnce(
      throwError(() => ({ status: 409, error: { message: 'El saldo cambió' } })),
    );
    api.catalogos.mockReturnValueOnce(of({ data: { lotes: [{ ...lote, disponible: 1 }] } }));
    await c.crear();
    expect(c.loteElegido()?.disponible).toBe(1);
    expect(c.formulario.controls.cantidad.value).toBe(2);
    expect(c.formulario.controls.motivo.value).toBe('Sobrante');
    expect(c.formulario.controls.cantidad.hasError('max')).toBe(true);
    expect(c.error()).toBe('El saldo cambió');
  });
  it('una respuesta tardía de otra orden no reemplaza los productos de la orden actual', async () => {
    const { c, api } = preparar();
    const anterior = new Subject<any>();
    api.catalogos.mockReturnValueOnce(anterior);
    const abrirAnterior = c.abrirSolicitud('ADICIONAL');
    c.ordenId = 'op2';
    c.ngOnChanges();
    await c.abrirSolicitud('DEVOLUCION');
    anterior.next({ data: { lotes: [{ ...lote, productoId: 'viejo' }] } });
    anterior.complete();
    await abrirAnterior;
    expect(c.tipoNuevo()).toBe('DEVOLUCION');
    expect(c.productos().some((p) => p.id === 'viejo')).toBe(false);
    expect(c.cargandoCatalogos()).toBe(false);
  });
  it('actualizar notifica al control y recarga los saldos del formulario abierto', async () => {
    const { c, api } = preparar();
    await c.abrirSolicitud('ADICIONAL');
    c.formulario.patchValue({ cantidad: 1, motivo: 'Faltante' });
    const evento = vi.fn();
    c.actualizada.subscribe(evento);
    api.catalogos.mockReturnValueOnce(of({ data: { lotes: [{ ...lote, disponible: 8 }] } }));
    await c.actualizar();
    expect(c.loteElegido()?.disponible).toBe(8);
    expect(c.formulario.controls.cantidad.value).toBe(1);
    expect(evento).toHaveBeenCalledOnce();
  });
  it('aprobar y ejecutar hace un solo envío y actualiza los saldos después de la respuesta', async () => {
    const { c, api } = preparar();
    c.modo = 'ordenes';
    const solicitud: any = {
      id: 's1',
      tipo: 'ADICIONAL',
      estado: 'PENDIENTE',
      orden: { numero: 'OP1', estado: 'EN_PRODUCCION' },
      producto: { nombre: 'Pollo' },
      cantidad: 1,
      unidadMedida: { simbolo: 'kg' },
      bodegaOrigen: { nombre: 'Principal' },
      bodegaDestino: { nombre: 'PEP' },
    };
    const pendiente = new Subject<any>();
    api.resolver.mockReturnValueOnce(pendiente);
    const evento = vi.fn();
    c.actualizada.subscribe(evento);
    const primero = c.resolver(solicitud, 'EJECUTAR');
    await vi.waitFor(() => expect(api.resolver).toHaveBeenCalledOnce());
    await c.resolver(solicitud, 'EJECUTAR');
    expect(evento).not.toHaveBeenCalled();
    pendiente.next({ data: {} });
    pendiente.complete();
    await primero;
    expect(evento).toHaveBeenCalledOnce();
    expect(api.resolver).toHaveBeenCalledWith('s1', 'EJECUTAR', 'Aprobado');
  });
});
