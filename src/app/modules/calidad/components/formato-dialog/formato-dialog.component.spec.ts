import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FormatoDialogComponent } from './formato-dialog.component';

describe('Código manual obligatorio de formatos de calidad', () => {
  const close = vi.fn();
  beforeEach(() => {
    close.mockClear();
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { tipos: [], programas: [] } },
        { provide: MatDialogRef, useValue: { close } },
      ],
    });
  });

  it('muestra el código y no guarda un formato sin él, con espacios o con un formato inválido', () => {
    const fixture = TestBed.createComponent(FormatoDialogComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[formControlName="codigo"]'),
    ).not.toBeNull();
    componente.form.patchValue({ nombre: 'Inspección', tipoInspeccionId: 't1' });
    for (const codigo of ['', '   ', 'INVÁLIDO', 'f-cal', 'X'.repeat(31)]) {
      componente.form.controls.codigo.setValue(codigo);
      componente.guardar();
      expect(close).not.toHaveBeenCalled();
    }
    componente.form.controls.codigo.setValue('F-CAL_001');
    componente.guardar();
    expect(close).toHaveBeenCalledWith(
      expect.objectContaining({ codigo: 'F-CAL_001', nombre: 'Inspección' }),
    );
  });

  it('carga el código histórico al editar y permite modificarlo explícitamente', () => {
    TestBed.overrideProvider(MAT_DIALOG_DATA, {
      useValue: {
        tipos: [],
        programas: [],
        formato: { codigo: 'CA-000020', nombre: 'Control', tipoInspeccionId: 't1', estado: true },
      },
    });
    const fixture = TestBed.createComponent(FormatoDialogComponent);
    fixture.detectChanges();
    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      '[formControlName="codigo"]',
    )!;
    expect(input.value).toBe('CA-000020');
    expect(input.readOnly).toBe(false);
    fixture.componentInstance.form.controls.codigo.setValue('F-CAL-002');
    fixture.componentInstance.guardar();
    expect(close).toHaveBeenCalledWith(expect.objectContaining({ codigo: 'F-CAL-002' }));
  });
});
