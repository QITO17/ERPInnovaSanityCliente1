import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, Subject } from 'rxjs';
import Swal from 'sweetalert2';
import { SessionService } from '../../../../core/auth/session.service';
import { CalidadApiService } from '../../services/calidad-api.service';
import { LugaresInspeccionTabComponent } from './lugares-inspeccion-tab.component';

describe('CRUD de lugares de inspección dentro de su punto de muestreo', () => {
  const categoria = { id: 'c1', nombre: 'Recepción', orden: 1, estado: true };
  const lugar = {
    id: 'l1',
    nombre: 'Cava',
    orden: 1,
    estado: true,
    categoriaLugarInspeccionId: 'c1',
  };
  const api = {
    listarCategoriasLugar: vi.fn(() => of({ data: [{ ...categoria }] })),
    listarLugaresInspeccion: vi.fn(() => of({ data: [{ ...lugar }] })),
    crearLugarInspeccion: vi.fn(() => of({ message: 'Creado' })),
    actualizarLugarInspeccion: vi.fn(() => of({ message: 'Actualizado' })),
  };
  const dialog = { open: vi.fn() };
  const permiso = vi.fn(() => true);
  beforeEach(() => {
    api.crearLugarInspeccion.mockClear();
    api.actualizarLugarInspeccion.mockClear();
    dialog.open.mockReset();
    permiso.mockReturnValue(true);
    TestBed.configureTestingModule({
      providers: [
        { provide: CalidadApiService, useValue: api },
        { provide: MatDialog, useValue: dialog },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
        { provide: SessionService, useValue: { hasPermission: permiso } },
      ],
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('expone crear y editar y mantiene la categoría elegida al guardar un lugar', () => {
    const fixture = TestBed.createComponent(LugaresInspeccionTabComponent);
    fixture.detectChanges();
    const vista = fixture.nativeElement as HTMLElement;
    expect(vista.querySelector('table th:last-child')?.textContent).toBe('Acciones');
    expect(vista.querySelector('[aria-label="Editar lugar de inspección"]')).not.toBeNull();
    const resultado = new Subject<string>();
    dialog.open.mockReturnValue({ afterClosed: () => resultado });
    fixture.componentInstance.abrirLugar();
    resultado.next('Cava nueva');
    expect(api.crearLugarInspeccion).toHaveBeenCalledWith('Cava nueva', 'c1');
    expect(fixture.componentInstance.categoriaSeleccionadaId()).toBe('c1');
    dialog.open.mockReturnValue({ afterClosed: () => of('Cava corregida') });
    fixture.componentInstance.abrirLugar(lugar);
    expect(api.actualizarLugarInspeccion).toHaveBeenCalledWith('l1', { nombre: 'Cava corregida' });
  });

  it('inactiva conservando el registro y puede reactivarlo, sin borrado definitivo', async () => {
    const fixture = TestBed.createComponent(LugaresInspeccionTabComponent);
    fixture.detectChanges();
    vi.spyOn(Swal, 'fire').mockResolvedValue({
      isConfirmed: true,
      isDenied: false,
      isDismissed: false,
    });
    await fixture.componentInstance.cambiarEstadoLugar(lugar);
    expect(api.actualizarLugarInspeccion).toHaveBeenCalledWith('l1', { estado: false });
    await fixture.componentInstance.cambiarEstadoLugar({ ...lugar, estado: false });
    expect(api.actualizarLugarInspeccion).toHaveBeenCalledWith('l1', { estado: true });
    fixture.componentInstance.categorias.set([{ ...categoria, estado: false }]);
    api.actualizarLugarInspeccion.mockClear();
    await fixture.componentInstance.cambiarEstadoLugar({ ...lugar, estado: false });
    expect(api.actualizarLugarInspeccion).not.toHaveBeenCalled();
  });

  it('oculta y bloquea las acciones cuando el usuario no tiene permisos', () => {
    permiso.mockReturnValue(false);
    const fixture = TestBed.createComponent(LugaresInspeccionTabComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.places-panel button')).toBeNull();
    fixture.componentInstance.abrirLugar();
    fixture.componentInstance.abrirLugar(lugar);
    expect(dialog.open).not.toHaveBeenCalled();
  });
});
