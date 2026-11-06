import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { CategoriaProductoFormDialogComponent } from '../pages/categoria-productos/components/categoria-producto-form-dialog/categoria-producto-form-dialog';
import { CategoriaProductoService } from '../pages/categoria-productos/services/categoria-producto';
import { BodegaFormDialogComponent } from '../pages/bodegas/components/bodega-form-dialog/bodega-form-dialog';
import { BodegaService } from '../pages/bodegas/services/bodega';

describe('Formularios con códigos internos automáticos', () => {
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
      },
    ]);
    expect(historico.codigo).toBe('ALMACEN');
  });
});
