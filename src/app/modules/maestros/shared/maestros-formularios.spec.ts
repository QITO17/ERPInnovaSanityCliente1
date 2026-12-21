import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Observable, of, Subject } from 'rxjs';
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
import { TercerosService } from '../pages/proveedores/services/terceros';
import { ProveedorFormDialogComponent } from '../pages/proveedores/components/proveedor-form-dialog/proveedor-form-dialog';
import { Proveedores } from '../pages/proveedores/proveedores';
import { Productos } from '../pages/productos/productos';
import { ProductoTableComponent } from '../pages/productos/components/producto-table/producto-table';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SessionService } from '../../../core/auth/session.service';
import { TerceroDetalleDialogComponent } from '../pages/proveedores/components/tercero-detalle-dialog/tercero-detalle-dialog.component';
import { ProveedorTableComponent } from '../pages/proveedores/components/proveedor-table/proveedor-table';

describe('Consulta informativa de terceros', () => {
  const tercero = {
    id: 'tercero', tipoDocumento: 'NIT', numeroDocumento: '900123',
    razonSocial: 'Cliente y proveedor', nombreComercial: 'Nombre comercial',
    estado: true, esCliente: true, esProveedor: true, telefono: '3001234567',
    nombreContactoTelefono: 'Ana · Compras', email: 'contacto@example.test',
    emailFacturacionElectronica: 'factura@example.test', ciudad: 'Bogotá',
    camaraComercio: { nombreOriginal: 'camara.pdf', url: '/api/terceros/tercero/documentos/camara/descarga' },
    rut: { nombreOriginal: 'rut.pdf', url: '/api/terceros/tercero/documentos/rut/descarga' },
  };

  it('permite ver detalle desde la tabla sin permisos para editar o eliminar', () => {
    const fixture = TestBed.createComponent(ProveedorTableComponent);
    fixture.componentRef.setInput('proveedores', [tercero]);
    fixture.detectChanges();
    const ver = vi.fn();
    fixture.componentInstance.view.subscribe(ver);
    const detalle = fixture.nativeElement.querySelector('button[aria-label="Ver detalle"]') as HTMLButtonElement;
    expect(detalle).toBeTruthy();
    detalle.click();
    expect(ver).toHaveBeenCalledWith(tercero);
    expect(fixture.nativeElement.querySelector('[aria-label="Editar"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label="Eliminar"]')).toBeNull();
  });

  function preparar(puedeEditar = false, getById: () => Observable<any> = vi.fn(() => of({ data: tercero }))) {
    const close = vi.fn(), descarga = new Subject<Blob>();
    const descargarDocumento = vi.fn(() => descarga);
    TestBed.configureTestingModule({ providers: [
      { provide: MAT_DIALOG_DATA, useValue: { id: 'tercero', razonSocial: 'Dato anterior de la tabla' } },
      { provide: MatDialogRef, useValue: { close } },
      { provide: SessionService, useValue: { hasPermission: (p: string) => p === 'Proveedores.Ver' || (puedeEditar && p === 'Proveedores.Editar') } },
      { provide: TercerosService, useValue: { getById, descargarDocumento } },
    ] });
    const fixture = TestBed.createComponent(TerceroDetalleDialogComponent);
    fixture.detectChanges();
    return { fixture, c: fixture.componentInstance, close, descargarDocumento, descarga };
  }

  it('consulta datos vigentes y muestra una ficha sin campos de formulario ni acciones de guardado', () => {
    const pendiente = new Subject<any>();
    const getById = vi.fn(() => pendiente);
    const { fixture, c, close } = preparar(false, getById);
    expect(fixture.nativeElement.textContent).toContain('Consultando la información');
    expect(getById).toHaveBeenCalledWith('tercero');
    pendiente.next({ data: tercero }); pendiente.complete();
    fixture.detectChanges();
    const vista = fixture.nativeElement as HTMLElement;
    for (const texto of ['Cliente y proveedor', 'Nombre comercial', '900123', 'Ana · Compras',
      'contacto@example.test', 'factura@example.test', 'Bogotá', 'camara.pdf', 'rut.pdf']) {
      expect(vista.textContent).toContain(texto);
    }
    expect(vista.textContent).not.toContain('Dato anterior de la tabla');
    expect(vista.textContent).toContain('No registrado');
    expect(vista.querySelector('form, input, select, textarea, mat-form-field')).toBeNull();
    expect(vista.textContent).not.toContain('Editar tercero');
    c.editar();
    expect(close).not.toHaveBeenCalled();
  });

  it('permite pasar a edición solamente con el permiso correspondiente', () => {
    const { fixture, close } = preparar(true);
    const editar = [...fixture.nativeElement.querySelectorAll('button')].find((b: any) => b.textContent.includes('Editar tercero')) as HTMLButtonElement;
    editar.click();
    expect(close).toHaveBeenCalledWith('editar');
  });

  it('muestra el error de descarga en el detalle y permite reintentar sin duplicar envíos', () => {
    const { fixture, c, descargarDocumento, descarga } = preparar();
    c.descargar(tercero.rut); c.descargar(tercero.rut);
    expect(descargarDocumento).toHaveBeenCalledOnce();
    expect(descargarDocumento).toHaveBeenCalledWith(tercero.rut.url);
    descarga.error({ error: { message: 'No se encontró el documento' } });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('No se encontró el documento');
    expect(c.descargando()).toBeNull();
    expect(c.tercero()?.id).toBe('tercero');
  });

  it('permite reintentar la consulta sin mostrar un formulario vacío', () => {
    const primera = new Subject<any>();
    const getById = vi.fn().mockReturnValueOnce(primera).mockReturnValueOnce(of({ data: tercero }));
    const { fixture } = preparar(false, getById);
    primera.error({ error: { message: 'No fue posible cargar el detalle' } });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No fue posible cargar el detalle');
    const reintentar = [...fixture.nativeElement.querySelectorAll('button')].find((b: any) => b.textContent.includes('Volver a intentar')) as HTMLButtonElement;
    reintentar.click(); fixture.detectChanges();
    expect(getById).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.textContent).toContain('Cliente y proveedor');
  });

  it('abre edición después de cerrar el detalle y vuelve a consultar el registro', () => {
    const cerrarDetalle = new Subject<string>();
    const getById = vi.fn(() => of({ data: tercero }));
    const open = vi.fn()
      .mockReturnValueOnce({ afterClosed: () => cerrarDetalle })
      .mockReturnValueOnce({ afterClosed: () => of(false) });
    TestBed.configureTestingModule({ providers: [
      { provide: TercerosService, useValue: { getById } },
      { provide: MatDialog, useValue: { open } },
      { provide: MatSnackBar, useValue: { open: vi.fn() } },
      { provide: SessionService, useValue: { hasPermission: () => true } },
      { provide: Router, useValue: {} },
    ] });
    TestBed.overrideComponent(Proveedores, { set: { template: '', imports: [] } });
    const c = TestBed.createComponent(Proveedores).componentInstance;
    c.verDetalle(tercero);
    expect(open).toHaveBeenCalledWith(TerceroDetalleDialogComponent, expect.objectContaining({ data: tercero }));
    expect(getById).not.toHaveBeenCalled();
    cerrarDetalle.next('editar'); cerrarDetalle.complete();
    expect(getById).toHaveBeenCalledWith('tercero');
    expect(open).toHaveBeenLastCalledWith(ProveedorFormDialogComponent, expect.objectContaining({ data: tercero }));
  });
});

describe('Edición y eliminación desde los catálogos', () => {
  it('consulta y actualiza terceros completos sin usar el endpoint exclusivo de proveedores', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const api = TestBed.inject(TercerosService), http = TestBed.inject(HttpTestingController);
    api.getById('cliente').subscribe();
    http.expectOne(r => r.method === 'GET' && r.url.endsWith('/terceros/cliente')).flush({ data: { id: 'cliente' } });
    const datos = { esCliente: true, esProveedor: false, emailFacturacionElectronica: 'factura@example.test' };
    api.update('cliente', datos).subscribe();
    const actualizacion = http.expectOne(r => r.method === 'PUT' && r.url.endsWith('/terceros/cliente'));
    expect(actualizacion.request.body).toEqual(datos);
    actualizacion.flush({ data: datos });
    http.verify();
  });
  it('conserva condición térmica y familia hasta que llegan los catálogos y al actualizar', () => {
    const categorias = new Subject<any>(), unidades = new Subject<any>();
    const update = vi.fn(() => of({ data: {} }));
    TestBed.configureTestingModule({ providers: [
      { provide: MAT_DIALOG_DATA, useValue: {
        id: 'mp', codigo: 'MP01', nombre: 'Pollo', tipoProducto: 'MP', estado: true,
        categoriaProducto: { id: 'car', codigo: 'MP-CAR' },
        unidadMedida: { id: 'kg' }, condicionTermica: { id: 'frio' }, familiaMpCarnica: { id: 'pollo' },
      } },
      { provide: MatDialogRef, useValue: { close: vi.fn() } },
      { provide: CategoriasProductosService, useValue: {
        getAll: () => categorias, getAllUnidades: () => unidades,
      } },
      { provide: ProductosService, useValue: {
        update, getCondicionesTermicas: () => of({ data: [] }), getFamiliasMpCarnicas: () => of({ data: [] }),
      } },
    ] });
    TestBed.overrideComponent(ProductoFormDialogComponent, { set: { template: '', imports: [] } });
    const fixture = TestBed.createComponent(ProductoFormDialogComponent);
    fixture.detectChanges();
    const c = fixture.componentInstance;
    expect(c.form.controls.condicionTermicaId.value).toBe('frio');
    expect(c.form.controls.familiaMpCarnicaId.value).toBe('pollo');
    c.guardar();
    expect(update).not.toHaveBeenCalled();
    categorias.next({ data: [
      { id: 'car', codigo: 'MP-CAR', nombre: 'Cárnicos', estado: true },
      { id: 'otra', nombre: 'Otra', estado: true },
    ] });
    unidades.next({ data: [{ id: 'kg', nombre: 'Kilogramo', estado: false }] });
    expect(c.unidadesMedida().map(u => u.id)).toContain('kg');
    expect(c.form.controls.condicionTermicaId.value).toBe('frio');
    expect(c.form.controls.familiaMpCarnicaId.value).toBe('pollo');
    c.guardar();
    expect(update).toHaveBeenCalledWith('mp', expect.objectContaining({
      condicionTermicaId: 'frio', familiaMpCarnicaId: 'pollo', unidadMedidaId: 'kg',
    }));
    c.form.controls.categoriaProductoId.setValue('otra');
    expect(c.form.controls.condicionTermicaId.value).toBeNull();
    expect(c.form.controls.familiaMpCarnicaId.value).toBeNull();
  });

  it.each(['producto', 'tercero'])('consulta el detalle vigente antes de abrir la edición de %s', tipo => {
    const respuesta = new Subject<any>();
    const getById = vi.fn(() => respuesta);
    const open = vi.fn(() => ({ afterClosed: () => of(false) }));
    TestBed.configureTestingModule({ providers: [
      { provide: ProductosService, useValue: { getById } },
      { provide: CategoriasProductosService, useValue: {} },
      { provide: TercerosService, useValue: { getById } },
      { provide: MatDialog, useValue: { open } },
      { provide: MatSnackBar, useValue: { open: vi.fn() } },
      { provide: SessionService, useValue: { hasPermission: () => true } },
      { provide: Router, useValue: {} },
    ] });
    const componente = tipo === 'producto' ? Productos : Proveedores;
    TestBed.overrideComponent(componente as any, { set: { template: '', imports: [] } });
    const c = TestBed.createComponent(componente as any).componentInstance as any;
    const editar = () => tipo === 'producto' ? c.editarProducto({ id: 'id' }) : c.editarProveedor({ id: 'id' });
    editar(); editar();
    expect(getById).toHaveBeenCalledOnce();
    expect(open).not.toHaveBeenCalled();
    const detalle = { id: 'id', nombre: 'Vigente', esCliente: true, esProveedor: false, emailFacturacionElectronica: 'factura@example.test' };
    respuesta.next({ data: detalle }); respuesta.complete();
    expect(open).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ data: detalle }));
    expect(c.cargandoEdicion()).toBe(false);
  });

  it('editar un tercero conserva roles, facturación y adjuntos usando el servicio unificado', () => {
    const respuesta = new Subject<any>();
    const update = vi.fn(() => respuesta);
    const tercero = {
      id: 'cliente', tipoDocumento: 'NIT', numeroDocumento: '123', razonSocial: 'Cliente',
      estado: true, esCliente: true, esProveedor: false,
      emailFacturacionElectronica: 'factura@example.test', nombreContactoTelefono: 'Compras',
      rut: { nombreOriginal: 'rut.pdf', url: '/api/terceros/cliente/documentos/doc/descarga' },
    };
    TestBed.configureTestingModule({ providers: [
      { provide: MAT_DIALOG_DATA, useValue: tercero },
      { provide: MatDialogRef, useValue: { close: vi.fn() } },
      { provide: TercerosService, useValue: { update } },
    ] });
    const fixture = TestBed.createComponent(ProveedorFormDialogComponent);
    const c = fixture.componentInstance;
    fixture.detectChanges();
    expect(c.documentosActuales).toEqual([tercero.rut]);
    c.guardar(); c.guardar();
    expect(update).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledWith('cliente', expect.objectContaining({
      esCliente: true, esProveedor: false, emailFacturacionElectronica: 'factura@example.test', nombreContactoTelefono: 'Compras',
    }));
    respuesta.error({ error: { message: 'Revisa el tercero' } });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Revisa el tercero');
    expect(c.loading()).toBe(false);
    expect(c.form.controls.emailFacturacionElectronica.value).toBe('factura@example.test');
  });

  it('el diálogo de edición muestra todos los datos recibidos, incluidos estado y roles en falso', async () => {
    const tercero = {
      id: 'tercero-completo', tipoDocumento: 'CC', numeroDocumento: '00123456',
      razonSocial: 'Persona natural', nombreComercial: 'Nombre comercial',
      telefono: '3007654321', nombreContactoTelefono: 'Responsable de compras',
      email: 'contacto@example.test', emailFacturacionElectronica: 'factura@example.test',
      direccion: 'Carrera 10 20 30', ciudad: 'Medellín', estado: false,
      esCliente: true, esProveedor: false,
      rut: { nombreOriginal: 'rut-vigente.pdf', url: '/api/terceros/id/documentos/rut/descarga' },
    };
    TestBed.configureTestingModule({ providers: [
      { provide: MAT_DIALOG_DATA, useValue: tercero },
      { provide: MatDialogRef, useValue: { close: vi.fn() } },
      { provide: TercerosService, useValue: {} },
    ] });
    const fixture = TestBed.createComponent(ProveedorFormDialogComponent);
    fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    for (const campo of ['numeroDocumento', 'razonSocial', 'nombreComercial', 'telefono', 'nombreContactoTelefono', 'email', 'emailFacturacionElectronica', 'direccion', 'ciudad'] as const) {
      expect(element.querySelector<HTMLInputElement>(`input[formControlName="${campo}"]`)?.value).toBe(tercero[campo]);
    }
    expect(element.querySelector('mat-select[formControlName="tipoDocumento"]')?.textContent).toContain('Cédula');
    expect(fixture.componentInstance.form.controls.esProveedor.value).toBe(false);
    expect(fixture.componentInstance.form.controls.estado.value).toBe(false);
    expect(element.textContent).toContain('rut-vigente.pdf');
  });

  it('el botón de eliminar emite el producto y solo aparece con permiso', () => {
    const fixture = TestBed.createComponent(ProductoTableComponent);
    fixture.componentRef.setInput('productos', [{ id: 'p', nombre: 'Producto', estado: true, tipoProducto: 'MP' }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button[aria-label="Eliminar"]')).toBeNull();
    fixture.componentRef.setInput('puedeEliminar', true);
    fixture.detectChanges();
    const eliminar = vi.fn();
    fixture.componentInstance.delete.subscribe(eliminar);
    fixture.nativeElement.querySelector('button[aria-label="Eliminar"]').click();
    expect(eliminar).toHaveBeenCalledWith(expect.objectContaining({ id: 'p' }));
    expect(fixture.nativeElement.querySelector('.mat-column-acciones').classList.contains('mat-mdc-table-sticky')).toBe(true);
  });
});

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
