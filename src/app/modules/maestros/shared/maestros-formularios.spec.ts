import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, Subject } from 'rxjs';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { errorInterceptor } from '../../../../core/interceptors/error.interceptor';
import { FormBuilder, Validators } from '@angular/forms';
import { TerceroCamposComponent } from '../pages/terceros/tercero-campos.component';
import { CategoriaProductoFormDialogComponent } from '../pages/categoria-productos/components/categoria-producto-form-dialog/categoria-producto-form-dialog';
import { CategoriaProductoService } from '../pages/categoria-productos/services/categoria-producto';
import { BodegaFormDialogComponent } from '../pages/bodegas/components/bodega-form-dialog/bodega-form-dialog';
import { BodegaService } from '../pages/bodegas/services/bodega';
import { ProductoFormDialogComponent } from '../pages/productos/components/producto-form-dialog/producto-form-dialog';
import { ProductosService } from '../pages/productos/services/productos';
import { CategoriasProductosService } from '../pages/productos/services/categorias-productos';

describe('Indicadores de campos obligatorios de terceros', () => {
  it('marca solamente los campos requeridos y actualiza la facturación según el rol', () => {
    const form = new FormBuilder().group({
      tipoDocumento: ['NIT', Validators.required],
      numeroDocumento: ['', Validators.required],
      razonSocial: [''],
      nombreComercial: [''],
      telefono: [''],
      nombreContactoTelefono: [''],
      email: ['', Validators.email],
      emailFacturacionElectronica: ['', Validators.email],
      direccion: [''],
      ciudad: [''],
      estado: [true],
    });
    const fixture = TestBed.createComponent(TerceroCamposComponent);
    fixture.componentRef.setInput('form', form);
    fixture.componentRef.setInput('mostrarFacturacion', true);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent?.toLowerCase()).not.toContain('opcional');
    expect(element.querySelectorAll('.mat-mdc-form-field-required-marker').length).toBe(2);
    expect(
      element.querySelector<HTMLInputElement>('[formControlName="numeroDocumento"]')?.required,
    ).toBe(true);
    expect(
      element.querySelector<HTMLInputElement>('[formControlName="razonSocial"]')?.required,
    ).toBe(false);
    form.controls.emailFacturacionElectronica.setValidators([
      Validators.required,
      Validators.email,
    ]);
    form.controls.emailFacturacionElectronica.updateValueAndValidity();
    fixture.detectChanges();
    expect(element.querySelectorAll('.mat-mdc-form-field-required-marker').length).toBe(3);
    expect(
      element.querySelector<HTMLInputElement>('[formControlName="emailFacturacionElectronica"]')
        ?.required,
    ).toBe(true);
  });
});

describe('Formularios con códigos internos automáticos', () => {
  it('muestra el error dentro del diálogo, conserva los datos y permite reintentar el guardado', async () => {
    const primera = new Subject<any>(),
      segunda = new Subject<any>();
    const create = vi.fn().mockReturnValueOnce(primera).mockReturnValueOnce(segunda);
    const close = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: null },
        { provide: MatDialogRef, useValue: { close } },
        { provide: CategoriaProductoService, useValue: { create } },
      ],
    });
    const fixture = TestBed.createComponent(CategoriaProductoFormDialogComponent);
    fixture.detectChanges();
    const c = fixture.componentInstance;
    c.form.patchValue({ nombre: 'Semielaborado', descripcion: 'Mezclas de producción' });
    c.guardar();
    expect(c.loading()).toBe(true);
    expect(c.form.disabled).toBe(true);
    primera.error({
      status: 422,
      error: { message: 'No fue posible guardar.', errors: [{ msg: 'Revisa la clasificación.' }] },
    });
    await fixture.whenStable();
    const alerta = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alerta.textContent).toContain('No fue posible guardar.');
    expect(alerta.textContent).toContain('Revisa la clasificación.');
    expect(c.form.controls.nombre.value).toBe('Semielaborado');
    expect(c.form.controls.descripcion.value).toBe('Mezclas de producción');
    expect(c.loading()).toBe(false);
    expect(c.form.enabled).toBe(true);
    expect(close).not.toHaveBeenCalled();
    c.guardar();
    expect(c.erroresGuardado()).toEqual([]);
    segunda.next({ data: { nombre: 'Semielaborado' } });
    segunda.complete();
    await fixture.whenStable();
    expect(close).toHaveBeenCalledWith(true);
    expect(create).toHaveBeenCalledTimes(2);
  });
  it('mantiene visible el fallo de actualización dentro del mismo formulario', async () => {
    const request = new Subject<any>();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            id: 'cat',
            nombre: 'Semielaborado',
            clasificacionMp: 'PERECEDERA',
            estado: true,
          },
        },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: CategoriaProductoService, useValue: { update: () => request } },
      ],
    });
    const fixture = TestBed.createComponent(CategoriaProductoFormDialogComponent);
    fixture.detectChanges();
    fixture.componentInstance.guardar();
    request.error({ status: 0 });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'No hay conexión',
    );
    expect(fixture.componentInstance.form.controls.nombre.value).toBe('Semielaborado');
    expect(fixture.componentInstance.loading()).toBe(false);
  });
  it('no envía nombres que quedan vacíos al quitar espacios', () => {
    const create = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: null },
        { provide: MatDialogRef, useValue: {} },
        { provide: CategoriaProductoService, useValue: { create } },
      ],
    });
    const c = TestBed.createComponent(CategoriaProductoFormDialogComponent).componentInstance;
    c.form.controls.nombre.setValue('   ');
    c.guardar();
    expect(create).not.toHaveBeenCalled();
    expect(c.form.controls.nombre.invalid).toBe(true);
  });
  it('crea una categoría sin mostrar ni enviar código y bloquea el envío repetido', () => {
    const create = vi.fn(() => new Subject());
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: null },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: CategoriaProductoService, useValue: { create } },
      ],
    });
    const fixture = TestBed.createComponent(CategoriaProductoFormDialogComponent);
    fixture.detectChanges();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[formControlName="codigo"]'),
    ).toBeNull();
    fixture.componentInstance.form.patchValue({ nombre: 'Empaques' });
    fixture.componentInstance.guardar();
    fixture.componentInstance.guardar();
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0]).toEqual([
      { nombre: 'Empaques', descripcion: null, clasificacionMp: 'NO_PERECEDERA', estado: true },
    ]);
  });

  it('crea una bodega sin código conservando la opción de destino de PT', () => {
    const create = vi.fn(() => new Subject());
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: null },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: BodegaService, useValue: { create } },
      ],
    });
    const fixture = TestBed.createComponent(BodegaFormDialogComponent);
    fixture.detectChanges();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[formControlName="codigo"]'),
    ).toBeNull();
    fixture.componentInstance.form.patchValue({
      nombre: 'Principal',
      tipo: 'PT',
      esBodegaPtDefault: true,
      esBodegaSeDefault: false,
    });
    fixture.componentInstance.guardar();
    fixture.componentInstance.guardar();
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0]).toEqual([
      {
        nombre: 'Principal',
        tipo: 'PT',
        descripcion: '',
        direccion: '',
        estado: true,
        esBodegaPtDefault: true,
        esBodegaSeDefault: false,
      },
    ]);
  });

  it('editar una categoría conserva su código histórico fuera del formulario y la solicitud', () => {
    const historico = {
      id: '1',
      codigo: 'MP-CAR',
      nombre: 'Cárnicos',
      clasificacionMp: 'PERECEDERA',
      estado: true,
    };
    const update = vi.fn(() => new Subject());
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: historico },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: CategoriaProductoService, useValue: { update } },
      ],
    });
    const fixture = TestBed.createComponent(CategoriaProductoFormDialogComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue({ nombre: 'Nueva categoría' });
    fixture.componentInstance.guardar();
    expect(update.mock.calls[0]).toEqual([
      '1',
      { nombre: 'Nueva categoría', descripcion: null, clasificacionMp: 'PERECEDERA', estado: true },
    ]);
    expect(historico.codigo).toBe('MP-CAR');
  });

  it('editar una bodega omite el código y retira el destino predeterminado al inactivarla', () => {
    const historico = {
      id: '1',
      codigo: 'ALMACEN',
      nombre: 'Principal',
      tipo: 'PT',
      estado: true,
      esBodegaPtDefault: true,
      esBodegaSeDefault: false,
    };
    const update = vi.fn(() => new Subject());
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: historico },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: BodegaService, useValue: { update } },
      ],
    });
    const fixture = TestBed.createComponent(BodegaFormDialogComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue({ estado: false });
    fixture.componentInstance.guardar();
    expect(update.mock.calls[0]).toEqual([
      '1',
      {
        nombre: 'Principal',
        tipo: 'PT',
        descripcion: '',
        direccion: '',
        estado: false,
        esBodegaPtDefault: false,
        esBodegaSeDefault: false,
      },
    ]);
    expect(historico.codigo).toBe('ALMACEN');
  });
});

describe('Errores de categorías atendidos por su diálogo', () => {
  it('crear y editar no disparan alertas globales ni redirigen al fallar', () => {
    const popup = vi
      .spyOn(Swal, 'fire')
      .mockResolvedValue({ isConfirmed: true, isDenied: false, isDismissed: false });
    const navigateByUrl = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { url: '/maestros/categoria-productos', navigateByUrl } },
      ],
    });
    const service = TestBed.inject(CategoriaProductoService),
      http = TestBed.inject(HttpTestingController);
    const datos = {
      nombre: 'Semielaborado',
      clasificacionMp: 'NO_PERECEDERA' as const,
      estado: true,
    };
    const errores: number[] = [];
    service.create(datos).subscribe({ error: (e) => errores.push(e.status) });
    http
      .expectOne((req) => req.method === 'POST')
      .flush({ message: 'Sin permiso para crear' }, { status: 403, statusText: 'Forbidden' });
    service.update('cat', datos).subscribe({ error: (e) => errores.push(e.status) });
    http
      .expectOne((req) => req.method === 'PUT')
      .flush({ message: 'Revisa los datos' }, { status: 422, statusText: 'Unprocessable Entity' });
    expect(errores).toEqual([403, 422]);
    expect(popup).not.toHaveBeenCalled();
    expect(navigateByUrl).not.toHaveBeenCalled();
    http.verify();
    popup.mockRestore();
  });
});

describe('Errores de productos atendidos por su diálogo', () => {
  it.each([false, true])(
    'muestra el rechazo dentro del diálogo, conserva los datos y permite reintentar (edición: %s)',
    (editando) => {
      const primera = new Subject<any>(),
        segunda = new Subject<any>();
      const guardar = vi.fn().mockReturnValueOnce(primera).mockReturnValueOnce(segunda);
      const close = vi.fn();
      const popup = vi.spyOn(Swal, 'fire').mockResolvedValue({
        isConfirmed: true,
        isDenied: false,
        isDismissed: false,
      });
      const producto = {
        id: 'producto',
        codigo: 'PT01',
        nombre: 'Pollo preparado',
        tipoProducto: 'PT',
        categoriaProductoId: 'categoria',
        unidadMedidaId: 'unidad',
        descripcion: '',
        estado: true,
      };
      TestBed.configureTestingModule({
        providers: [
          { provide: MAT_DIALOG_DATA, useValue: editando ? producto : null },
          { provide: MatDialogRef, useValue: { close } },
          {
            provide: ProductosService,
            useValue: {
              create: guardar,
              update: guardar,
              getCondicionesTermicas: () => of({ data: [] }),
              getFamiliasMpCarnicas: () => of({ data: [] }),
            },
          },
          {
            provide: CategoriasProductosService,
            useValue: {
              getAll: () => of({ data: [{ id: 'categoria', nombre: 'Preparados', estado: true }] }),
              getAllUnidades: () =>
                of({ data: [{ id: 'unidad', nombre: 'Kilogramo', estado: true }] }),
            },
          },
        ],
      });
      const fixture = TestBed.createComponent(ProductoFormDialogComponent);
      fixture.detectChanges();
      const c = fixture.componentInstance;
      c.form.patchValue({ ...producto, nombre: 'Nombre corregido' } as any);
      const datos = c.form.getRawValue();
      c.guardar();
      c.guardar();
      expect(guardar).toHaveBeenCalledOnce();
      expect(c.form.disabled).toBe(true);
      expect(c.loading()).toBe(true);
      c.cancelar();
      expect(close).not.toHaveBeenCalled();
      const mensaje = 'No se puede modificar el producto porque está asociado a una orden.';
      primera.error({
        status: 409,
        error: {
          message: mensaje,
          errors: [{ msg: mensaje }, { msg: 'Revisa el tipo del producto.' }],
        },
      });
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;
      const alerta = element.querySelector('[role="alert"]')!;
      expect(alerta.textContent).toContain(mensaje);
      expect(c.erroresGuardado()).toEqual([mensaje, 'Revisa el tipo del producto.']);
      expect(element.querySelector('mat-dialog-content')?.contains(alerta)).toBe(false);
      expect(c.form.getRawValue()).toEqual(datos);
      expect(c.form.enabled).toBe(true);
      expect(c.loading()).toBe(false);
      expect(close).not.toHaveBeenCalled();
      expect(popup).not.toHaveBeenCalled();
      c.guardar();
      fixture.detectChanges();
      expect(element.querySelector('[role="alert"]')).toBeNull();
      segunda.next({ data: producto, message: 'Guardado' });
      segunda.complete();
      expect(close).toHaveBeenCalledWith(true);
      expect(popup).not.toHaveBeenCalled();
      popup.mockRestore();
    },
  );

  it('crear y editar entregan los errores al formulario sin abrir alertas globales', () => {
    const popup = vi.spyOn(Swal, 'fire').mockResolvedValue({
      isConfirmed: true,
      isDenied: false,
      isDismissed: false,
    });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { url: '/maestros/productos', navigateByUrl: vi.fn() } },
      ],
    });
    const service = TestBed.inject(ProductosService);
    const http = TestBed.inject(HttpTestingController);
    const datos = {
      nombre: 'Pollo',
      tipoProducto: 'PT' as const,
      categoriaProductoId: 'categoria',
      unidadMedidaId: 'unidad',
      estado: true,
    };
    const errores: number[] = [];
    service.create(datos).subscribe({ error: (e) => errores.push(e.status) });
    http
      .expectOne((r) => r.method === 'POST')
      .flush({ message: 'Revisa los datos' }, { status: 422, statusText: 'Unprocessable Entity' });
    service.update('producto', datos).subscribe({ error: (e) => errores.push(e.status) });
    http
      .expectOne((r) => r.method === 'PUT')
      .flush({ message: 'El producto está en una orden' }, { status: 409, statusText: 'Conflict' });
    expect(errores).toEqual([422, 409]);
    expect(popup).not.toHaveBeenCalled();
    http.verify();
    popup.mockRestore();
  });
});
