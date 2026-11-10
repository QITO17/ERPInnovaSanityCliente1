import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { PermissionsService } from '../../../permissions/services/permissions.service';
import { RolesService } from '../../services/roles.service';
import { RoleFormDialogComponent } from './role-form-dialog.component';

describe('Búsqueda de permisos al crear o editar un rol', () => {
  const permisos = [
    {
      id: '1',
      nombre: 'Ver inspecciones',
      codigo: 'calidad.ver',
      descripcion: 'Consulta de inspección',
    },
    {
      id: '2',
      nombre: 'Editar inspecciones',
      codigo: 'calidad.editar',
      descripcion: 'Modificación de formatos',
    },
    {
      id: '3',
      nombre: 'Ver inventario',
      codigo: 'inventario.ver',
      descripcion: 'Consulta de existencias',
    },
  ];
  const respuesta = new Subject<{ data: typeof permisos }>();
  const create = vi.fn(() => new Subject());

  beforeEach(() => {
    create.mockClear();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            role: {
              id: 'r1',
              nombre: 'Operador',
              descripcion: 'Rol de operación',
              estado: true,
              permisos: [permisos[2]],
            },
          },
        },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: PermissionsService, useValue: { getAll: () => respuesta } },
        { provide: RolesService, useValue: { create, update: create } },
      ],
    });
  });

  function abrir() {
    const fixture = TestBed.createComponent(RoleFormDialogComponent);
    fixture.detectChanges();
    respuesta.next({ data: permisos });
    respuesta.complete();
    fixture.detectChanges();
    return fixture;
  }

  it('busca ignorando tildes y combina nombre, código y descripción sin perder la selección oculta', () => {
    const fixture = abrir();
    const componente = fixture.componentInstance;
    componente.busquedaPermisos.set('CALIDAD inspeccion');
    fixture.detectChanges();
    expect(componente.modulosVisibles).toEqual(['calidad']);
    expect(componente.getPermissionsByModule('calidad').map((permiso) => permiso.id)).toEqual([
      '1',
      '2',
    ]);
    expect(componente.isPermissionSelected('3')).toBe(true);
    componente.busquedaPermisos.set('modificacion');
    expect(componente.getPermissionsByModule('calidad').map((permiso) => permiso.id)).toEqual([
      '2',
    ]);
    componente.selectAllModulePermissions('calidad', true);
    expect([...componente.selectedPermissionIds].sort()).toEqual(['2', '3']);
    componente.selectAllModulePermissions('calidad', false);
    expect([...componente.selectedPermissionIds]).toEqual(['3']);
    componente.save();
    expect(create).toHaveBeenCalledWith('r1', expect.objectContaining({ permisos: ['3'] }));
  });

  it('muestra un estado sin coincidencias y permite limpiar desde el buscador', () => {
    // Each fixture has an independent asynchronous permission request.
    const permisos$ = new Subject<{ data: typeof permisos }>();
    TestBed.overrideProvider(PermissionsService, { useValue: { getAll: () => permisos$ } });
    const fixture = TestBed.createComponent(RoleFormDialogComponent);
    fixture.detectChanges();
    permisos$.next({ data: permisos });
    permisos$.complete();
    fixture.detectChanges();
    const vista = fixture.nativeElement as HTMLElement;
    const input = vista.querySelector<HTMLInputElement>('input[type="search"]')!;
    input.value = 'No existe';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(vista.querySelector('[role="status"]')?.textContent).toContain(
      'No hay permisos que coincidan',
    );
    expect(fixture.componentInstance.isPermissionSelected('3')).toBe(true);
    vista.querySelector<HTMLButtonElement>('[aria-label="Limpiar búsqueda de permisos"]')!.click();
    fixture.detectChanges();
    expect(input.value).toBe('');
    expect(fixture.componentInstance.modulosVisibles).toEqual(['calidad', 'inventario']);
  });
});
