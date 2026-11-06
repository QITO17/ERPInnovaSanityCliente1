import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MaestroDialogComponent } from './maestro-dialog.component';

describe('Catálogos de calidad con código interno', () => {
  it('permite crear sin mostrar ni enviar el código', () => {
    const close = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            config: {
              key: 'campos-accion-correctiva',
              titulo: 'Campos de acción correctiva',
              camposExtra: ['orden', 'obligatorio'],
            },
            unidades: [],
            tiposCampo: [],
            categorias: [],
          },
        },
        { provide: MatDialogRef, useValue: { close } },
      ],
    });
    const fixture = TestBed.createComponent(MaestroDialogComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[formControlName="codigo"]')).toBeNull();
    expect(fixture.componentInstance.tituloFormulario).toBe('Nuevo campo de acción correctiva');
    fixture.componentInstance.form.patchValue({ nombre: 'Tratamiento realizado' });
    fixture.componentInstance.guardar();
    expect(close).toHaveBeenCalled();
    expect(close.mock.calls[0][0].nombre).toBe('Tratamiento realizado');
    expect('codigo' in close.mock.calls[0][0]).toBe(false);
  });
});
