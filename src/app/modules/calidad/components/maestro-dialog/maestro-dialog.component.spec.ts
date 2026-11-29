import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MaestroDialogComponent } from './maestro-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, of } from 'rxjs';
import { MaestroTabComponent } from '../maestro-tab/maestro-tab.component';
import { CalidadApiService } from '../../services/calidad-api.service';
import { SessionService } from '../../../../core/auth/session.service';
import { ConfiguracionCalidadComponent } from '../../pages/configuracion-calidad/configuracion-calidad.component';

describe('Catálogos de calidad con código interno', () => {
  it('publica la categoría recién guardada sin esperar a recargar el catálogo', () => {
    const listaPendiente = new Subject<any>();
    const categoria = { id: 'nueva', codigo: 'CA-1', nombre: 'Equipos', estado: true, orden: 1 };
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MatDialog,
          useValue: { open: () => ({ afterClosed: () => of({ nombre: 'Equipos', orden: 1 }) }) },
        },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
        { provide: SessionService, useValue: { hasPermission: () => true } },
        {
          provide: CalidadApiService,
          useValue: { crear: () => of({ data: categoria }), listar: () => listaPendiente },
        },
      ],
    });
    TestBed.overrideComponent(MaestroTabComponent, { set: { template: '', imports: [] } });
    TestBed.overrideComponent(ConfiguracionCalidadComponent, {
      set: { template: '', imports: [] },
    });
    const padre = TestBed.createComponent(ConfiguracionCalidadComponent).componentInstance;
    const tab = TestBed.createComponent(MaestroTabComponent).componentInstance;
    tab.config = padre.tabsChecklists[0];
    tab.catalogoActualizado.subscribe((e) => padre.actualizarCatalogo(e));
    tab.abrir();
    expect(padre.categorias()).toEqual([categoria]);
    expect(tab.cargando()).toBe(true);
    const dialogo = vi.spyOn(TestBed.inject(MatDialog), 'open');
    tab.cargando.set(false);
    tab.config = padre.tabsChecklists[1];
    tab.categorias = padre.categorias();
    tab.abrir();
    expect(dialogo).toHaveBeenCalledWith(
      MaestroDialogComponent,
      expect.objectContaining({ data: expect.objectContaining({ categorias: [categoria] }) }),
    );
  });
  it('sugiere la siguiente posición por categoría usando también filas fuera de la página actual', () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            config: {
              key: 'elementos-inspeccion',
              titulo: 'Elementos',
              camposExtra: ['orden', 'categoriaElementoId'],
            },
            categorias: [],
            tiposCampo: [],
            unidades: [],
            categoriaInicialId: 'a',
            registros: [
              { categoriaElementoId: 'a', orden: 2 },
              { categoriaElementoId: 'a', orden: 12, estado: false },
              { categoriaElementoId: 'b', orden: 4 },
            ],
          },
        },
      ],
    });
    const c = TestBed.createComponent(MaestroDialogComponent).componentInstance;
    expect(c.form.controls.orden.value).toBe(13);
    c.form.controls.categoriaElementoId.setValue('b');
    expect(c.form.controls.orden.value).toBe(5);
    c.form.controls.orden.setValue(8);
    c.form.controls.orden.markAsDirty();
    c.form.controls.categoriaElementoId.setValue('a');
    expect(c.form.controls.orden.value).toBe(8);
    c.usarSiguiente();
    expect(c.form.controls.orden.value).toBe(13);
  });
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
