import { TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { of, Subject, throwError } from 'rxjs';
import { SessionService } from '../../core/auth/session.service';
import { Inventario } from './inventario';
import { InventarioService } from './inventario.service';
import { ProductoOperacionDialog } from './producto-operacion.dialog';
import { AppHeader } from '../../layouts/components/app-header/app-header';
import { AppFooter } from '../../layouts/components/app-footer/app-footer';

describe('Actualización de captura de inventario', () => {
  function preparar(api: object = {}) {
    TestBed.configureTestingModule({
      providers: [
        { provide: MatDialog, useValue: {} },
        { provide: InventarioService, useValue: api },
        { provide: SessionService, useValue: { hasPermission: () => true } },
      ],
    });
    TestBed.overrideComponent(Inventario, { set: { template: '', imports: [] } });
    const c = TestBed.createComponent(Inventario).componentInstance;
    c.catalogos.set({
      productos: [
        {
          id: 'p',
          nombre: 'Pollo',
          unidadMedidaId: 'kg',
          categoriaProductoId: 'cat',
          tipoProducto: 'MP',
        },
      ],
      categorias: [
        { id: 'cat', nombre: 'Perecederos', requiereLote: true, requiereFechaVencimiento: true },
      ],
      unidades: [],
      bodegas: [],
      capacidades: { filtroTipoProducto: true },
    });
    c.conteoForm.patchValue({ bodegaId: 'b', nota: 'Conteo verificado' });
    return c;
  }
  const linea = {
    productoId: 'p',
    lote: 'L1',
    fechaVencimiento: '2027-01-01',
    fechaVencimientoOriginal: '2027-01-01',
    unidadMedidaId: 'kg',
    unidad: 'kg',
    cantidad: '12.500',
    disponible: '10.000',
    bodegaDestinoId: '',
  };

  it('exige lote y vencimiento y permite editar sin duplicar ni perder fracciones', () => {
    const c = preparar();
    expect(c.capturar('conteos', { ...linea, lote: null })).toContain('requiere lote');
    expect(c.capturar('conteos', { ...linea, fechaVencimiento: null })).toContain('requiere fecha');
    expect(c.capturar('conteos', linea)).toBeNull();
    expect(c.capturar('conteos', { ...linea, cantidad: '13.250', lote: 'L2' }, 0)).toBeNull();
    expect(c.detallesConteo.length).toBe(1);
    expect(c.detallesConteo.at(0).value).toMatchObject({ lote: 'L2', cantidadContada: '13.25' });
    expect(c.capturar('conteos', { ...linea, lote: 'L2' })).toContain('ya está');
  });
  it('recarga saldos de un conteo nuevo sin perder lo contado y usa el saldo físico congelado', () => {
    const c = preparar({
      existenciasCompletas: () =>
        of([
          {
            productoId: 'p',
            unidadMedidaId: 'kg',
            lote: 'L1',
            fechaVencimiento: '2027-01-01',
            inventarioFisico: '11.000',
            inventarioDisponible: '0.000',
          },
        ]),
    });
    c.capturar('conteos', linea);
    c.stockConflict.set(true);
    c.recargarConteo();
    expect(c.detallesConteo.at(0).value).toMatchObject({
      cantidadSistema: '11.000',
      cantidadContada: '12.5',
    });
    expect(c.stockConflict()).toBe(false);
  });
  it('bloquea el doble guardado y conserva la clave del reintento tras un error de red', () => {
    const respuesta = new Subject<any>();
    const crearConteo = vi.fn(() => respuesta);
    const c = preparar({ crearConteo });
    c.capturar('conteos', linea);
    c.guardarConteo();
    c.guardarConteo();
    expect(crearConteo).toHaveBeenCalledTimes(1);
    const primero = crearConteo.mock.calls[0] as unknown as [any];
    respuesta.error({ status: 0, message: 'Sin conexión' });
    c.guardarConteo();
    expect(crearConteo).toHaveBeenCalledTimes(2);
    expect((crearConteo.mock.calls[1] as unknown as [any])[0].idempotencia).toBe(
      primero[0].idempotencia,
    );
  });
  it('habilita Guardar con saldo inicial cero al completar la nota y envía el conteo', async () => {
    const crearConteo = vi.fn(() => new Subject<any>());
    const catalogos = {
      productos: [{ id: 'p', nombre: 'Pollo', unidadMedidaId: 'kg', categoriaProductoId: 'cat' }],
      bodegas: [{ id: 'b', nombre: 'Principal' }],
      unidades: [{ id: 'kg', nombre: 'Kilogramos' }],
      categorias: [{ id: 'cat', requiereLote: true, requiereFechaVencimiento: true }],
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: MatDialog, useValue: {} },
        { provide: SessionService, useValue: { hasPermission: () => true } },
        {
          provide: InventarioService,
          useValue: {
            catalogos: () => of({ data: catalogos }),
            existencias: () => of({ data: { filas: [], total: 0, pagina: 1, limite: 20 } }),
            crearConteo,
          },
        },
      ],
    });
    TestBed.overrideComponent(Inventario, {
      remove: { imports: [AppHeader, AppFooter] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    const fixture = TestBed.createComponent(Inventario);
    const c = fixture.componentInstance;
    fixture.detectChanges();
    c.vista.set('conteos');
    c.nuevoConteo(false);
    c.conteoForm.controls.bodegaId.setValue('b');
    c.capturar('conteos', { ...linea, lote: 'INICIAL', disponible: '0', cantidad: '25.5' });
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const boton = element.querySelector(
      '.conteo-editor button[type="submit"]',
    ) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);
    expect(element.querySelector('#conteo-ayuda-guardado')?.textContent).toContain(
      'Completa la nota',
    );
    const nota = element.querySelector(
      '.conteo-editor textarea[formControlName="nota"]',
    ) as HTMLTextAreaElement;
    nota.value = '   ';
    nota.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(boton.disabled).toBe(true);
    expect(element.querySelector('#conteo-ayuda-guardado')?.textContent).toContain(
      'Completa la nota',
    );
    nota.value = 'Inventario inicial';
    nota.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(boton.disabled).toBe(false);
    expect(element.querySelector('#conteo-ayuda-guardado')).toBeNull();
    const cantidad = element.querySelector(
      '.conteo-editor input[formControlName="cantidadContada"]',
    ) as HTMLInputElement;
    cantidad.value = '25,5';
    cantidad.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(boton.disabled).toBe(true);
    expect(element.querySelector('#conteo-ayuda-guardado')?.textContent).toContain(
      'separados por punto',
    );
    cantidad.value = '25.5';
    cantidad.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(boton.disabled).toBe(false);
    boton.click();
    expect(crearConteo).toHaveBeenCalledWith(
      expect.objectContaining({
        nota: 'Inventario inicial',
        detalles: [expect.objectContaining({ cantidadSistema: '0', cantidadContada: '25.5' })],
      }),
    );
  });
  it('el diálogo valida las reglas y reconoce un lote existente al editarlo', async () => {
    const agregar = vi.fn(() => null);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            tipo: 'conteos',
            bodegaId: 'b',
            bodegaNombre: 'Principal',
            linea,
            agregar,
            catalogos: {
              productos: [
                {
                  id: 'p',
                  nombre: 'Pollo',
                  codigo: 'MP01',
                  unidadMedidaId: 'kg',
                  categoriaProductoId: 'cat',
                },
              ],
              categorias: [{ id: 'cat', requiereLote: true, requiereFechaVencimiento: true }],
              unidades: [],
              bodegas: [],
            },
          },
        },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        {
          provide: InventarioService,
          useValue: {
            existenciasCompletas: () =>
              of([
                {
                  productoId: 'p',
                  unidadMedidaId: 'kg',
                  lote: 'L1',
                  fechaVencimiento: '2027-01-01',
                  inventarioFisico: '10.000',
                  inventarioDisponible: '0.000',
                },
              ]),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(ProductoOperacionDialog);
    const c = fixture.componentInstance;
    await vi.waitFor(() => expect(c.cargando()).toBe(false));
    expect(c.form.controls.nuevoLote.value).toBe(false);
    expect(c.seleccion()?.lote).toBe('L1');
    c.form.controls.nuevoLote.setValue(true);
    c.cambiarModoLote();
    await vi.waitFor(() => expect(c.cargando()).toBe(false));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="cantidad-sistema"]').disabled).toBe(
      true,
    );
    expect(fixture.nativeElement.querySelector('.balance-help').textContent).toContain(
      'saldo actual',
    );
    c.form.controls.loteNuevo.setValue('');
    expect(c.form.controls.loteNuevo.invalid).toBe(true);
    c.form.controls.loteNuevo.setValue('L1');
    c.agregar();
    expect(agregar).toHaveBeenCalledWith(
      expect.objectContaining({ disponible: '10.000', cantidad: '12.500' }),
    );
  });
  it('la tarjeta de inventario inicial habilita la captura manual y desactiva el saldo sin bloquear lo contado', async () => {
    const agregar = vi.fn(() => null);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            tipo: 'conteos',
            bodegaId: 'b',
            bodegaNombre: 'Principal',
            productoId: 'p',
            agregar,
            catalogos: {
              productos: [
                { id: 'p', nombre: 'Pollo', unidadMedidaId: 'kg', categoriaProductoId: 'cat' },
              ],
              categorias: [{ id: 'cat', requiereLote: true, requiereFechaVencimiento: true }],
              unidades: [{ id: 'kg', nombre: 'Kilogramos' }],
              bodegas: [],
            },
          },
        },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: InventarioService, useValue: { existenciasCompletas: () => of([]) } },
      ],
    });
    const fixture = TestBed.createComponent(ProductoOperacionDialog);
    const c = fixture.componentInstance;
    await vi.waitFor(() => expect(c.cargando()).toBe(false));
    fixture.detectChanges();
    const saldo = () =>
      fixture.nativeElement.querySelector('[data-testid="cantidad-sistema"]') as HTMLInputElement;
    expect(saldo().disabled).toBe(false);
    const tarjeta = fixture.nativeElement.querySelector('.new-stock-card');
    expect(tarjeta.textContent).toContain('inventario inicial');
    tarjeta.querySelector('input[type="checkbox"]').click();
    await vi.waitFor(() => expect(c.cargando()).toBe(false));
    fixture.detectChanges();
    expect(tarjeta.classList.contains('active')).toBe(true);
    expect(saldo().disabled).toBe(true);
    expect(saldo().value).toBe('0');
    expect(fixture.nativeElement.querySelector('[formControlName="texto"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[formControlName="cantidad"]').disabled).toBe(
      false,
    );
    expect(c.form.controls.loteNuevo.invalid).toBe(true);
    expect(c.form.controls.fechaVencimientoNueva.invalid).toBe(true);
    for (const [campo, valor] of Object.entries({
      loteNuevo: 'INICIAL',
      fechaVencimientoNueva: '2027-12-31',
      cantidad: '25.500',
    })) {
      const entrada = fixture.nativeElement.querySelector(
        `[formControlName="${campo}"]`,
      ) as HTMLInputElement;
      entrada.value = valor;
      entrada.dispatchEvent(new Event('input', { bubbles: true }));
    }
    await fixture.whenStable();
    expect(c.unidadSeleccionada()).toBe('Kilogramos');
    const boton = fixture.nativeElement.querySelector(
      'mat-dialog-actions button[mat-flat-button]',
    ) as HTMLButtonElement;
    expect(boton.disabled).toBe(false);
    boton.click();
    expect(agregar).toHaveBeenCalledWith(
      expect.objectContaining({ lote: 'INICIAL', cantidad: '25.500', disponible: '0' }),
    );
    expect(c.form.controls.nuevoLote.value).toBe(false);
  });
  it('al editar una línea nueva activa la tarjeta y al volver al modo registrado recupera el lote sin perder la cantidad', async () => {
    const existencias: any[] = [];
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            tipo: 'conteos',
            bodegaId: 'b',
            linea,
            agregar: vi.fn(),
            catalogos: {
              productos: [{ id: 'p', nombre: 'Pollo', unidadMedidaId: 'kg' }],
              categorias: [],
              unidades: [],
              bodegas: [],
            },
          },
        },
        {
          provide: InventarioService,
          useValue: { existenciasCompletas: () => of([...existencias]) },
        },
      ],
    });
    const fixture = TestBed.createComponent(ProductoOperacionDialog);
    const c = fixture.componentInstance;
    await vi.waitFor(() => expect(c.cargando()).toBe(false));
    expect(c.form.controls.nuevoLote.value).toBe(true);
    expect(c.form.controls.loteNuevo.value).toBe('L1');
    existencias.push({
      productoId: 'p',
      unidadMedidaId: 'kg',
      unidad: 'kg',
      lote: 'L1',
      fechaVencimiento: '2027-01-01',
      inventarioDisponible: '3.000',
    });
    c.form.controls.nuevoLote.setValue(false);
    c.cambiarModoLote();
    await vi.waitFor(() => expect(c.cargando()).toBe(false));
    expect(c.seleccion()?.lote).toBe('L1');
    expect(c.cantidadSistema()).toBe('3');
    expect(c.form.controls.cantidad.value).toBe('12.500');
    expect(c.capturaValida()).toBe(true);
  });
  it('un error al consultar existencias no convierte un saldo desconocido en cero', async () => {
    const existenciasCompletas = vi
      .fn()
      .mockReturnValueOnce(throwError(() => ({ status: 500 })))
      .mockReturnValueOnce(of([]));
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            tipo: 'conteos',
            bodegaId: 'b',
            linea,
            agregar: vi.fn(),
            catalogos: {
              productos: [{ id: 'p', nombre: 'Pollo', unidadMedidaId: 'kg' }],
              categorias: [],
              unidades: [],
              bodegas: [],
            },
          },
        },
        {
          provide: InventarioService,
          useValue: { existenciasCompletas },
        },
      ],
    });
    const fixture = TestBed.createComponent(ProductoOperacionDialog);
    const c = fixture.componentInstance;
    await vi.waitFor(() => expect(c.consultaFallida()).toBe(true));
    expect(c.capturaValida()).toBe(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#captura-ayuda-guardado').textContent).toContain(
      'No se puede asumir un saldo de cero',
    );
    const reintentar = fixture.nativeElement.querySelector(
      'button[mat-stroked-button]',
    ) as HTMLButtonElement;
    reintentar.click();
    await vi.waitFor(() => expect(c.cargando()).toBe(false));
    expect(c.consultaFallida()).toBe(false);
    expect(c.form.controls.nuevoLote.value).toBe(true);
    expect(c.form.controls.cantidad.value).toBe('12.500');
    expect(c.capturaValida()).toBe(true);
  });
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
