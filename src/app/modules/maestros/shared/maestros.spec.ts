import { TestBed } from '@angular/core/testing';
import {
  MaestroFiltros,
  filtroMaestroVacio,
  fuenteMaestros,
  aplicarFiltroMaestro,
} from './maestro-filtros';
import { CategoriaProductoTable } from '../pages/categoria-productos/components/categoria-producto-table/categoria-producto-table';
import { BodegaTable } from '../pages/bodegas/components/bodega-table/bodega-table';
import { SessionService } from '../../../core/auth/session.service';
import { CategoriaProducto } from '../pages/categoria-productos/models/categoria-producto.model';
import { Bodega } from '../pages/bodegas/models/bodega.model';

describe('Filtros compartidos de Maestros', () => {
  it('combina búsqueda sin acentos, estado y rol y vuelve a la primera página', () => {
    const fuente = fuenteMaestros<{
      nombre: string;
      estado: boolean;
      esCliente: boolean;
      esProveedor: boolean;
    }>((fila) => [fila.nombre]);
    fuente.data = [
      { nombre: 'Cárnicos', estado: true, esCliente: true, esProveedor: true },
      { nombre: 'Cárnicos inactivos', estado: false, esCliente: true, esProveedor: true },
      { nombre: 'Otro cliente', estado: true, esCliente: true, esProveedor: false },
    ];
    aplicarFiltroMaestro(fuente, { busqueda: ' CARNICOS ', estado: 'activos', rol: 'ambos' });
    expect(fuente.filteredData.map((fila) => fila.nombre)).toEqual(['Cárnicos']);
    aplicarFiltroMaestro(fuente, filtroMaestroVacio());
    expect(fuente.filteredData).toHaveLength(3);
  });

  it('limpia simultáneamente la búsqueda y las selecciones del formulario', () => {
    const fixture = TestBed.createComponent(MaestroFiltros);
    fixture.componentRef.setInput('conRoles', true);
    fixture.detectChanges();
    const cambios = vi.fn();
    fixture.componentInstance.filtroChange.subscribe(cambios);
    fixture.componentInstance.cambiar({
      busqueda: 'Almacen',
      estado: 'inactivos',
      rol: 'proveedores',
    });
    fixture.detectChanges();
    const limpiar = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.limpiar',
    )!;
    limpiar.click();
    fixture.detectChanges();
    expect(cambios).toHaveBeenLastCalledWith(filtroMaestroVacio());
    expect(limpiar.disabled).toBe(true);
    expect((fixture.nativeElement as HTMLElement).querySelector('input')?.value).toBe('');
  });
});

describe('Códigos internos ocultos en los catálogos de Maestros', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [{ provide: SessionService, useValue: { hasPermission: () => true } }],
    }),
  );

  it('categorías no muestra ni busca el código y mantiene el filtro de estado al cambiar los datos', () => {
    const fixture = TestBed.createComponent(CategoriaProductoTable);
    const filas: CategoriaProducto[] = [
      {
        id: '1',
        codigo: 'MP-CAR',
        nombre: 'Cárnicos',
        clasificacionMp: 'PERECEDERA',
        estado: true,
      },
    ];
    fixture.componentRef.setInput('categorias', filas);
    fixture.detectChanges();
    const vista = fixture.nativeElement as HTMLElement;
    expect(vista.querySelector('.mat-column-codigo')).toBeNull();
    expect(vista.textContent).not.toContain('MP-CAR');
    fixture.componentInstance.applyFilter({ ...filtroMaestroVacio(), busqueda: 'MP-CAR' });
    expect(fixture.componentInstance.dataSource.filteredData).toEqual([]);
    fixture.componentInstance.applyFilter({ ...filtroMaestroVacio(), estado: 'inactivos' });
    fixture.componentRef.setInput('categorias', [
      ...filas,
      { ...filas[0], id: '2', nombre: 'Empaque', estado: false },
    ]);
    fixture.detectChanges();
    expect(fixture.componentInstance.dataSource.filteredData.map((fila) => fila.nombre)).toEqual([
      'Empaque',
    ]);
    fixture.componentInstance.paginator.pageIndex = 2;
    fixture.componentInstance.applyFilter(filtroMaestroVacio());
    expect(fixture.componentInstance.paginator.pageIndex).toBe(0);
  });

  it('bodegas oculta el código y permite buscar por dirección y destino de PT', () => {
    const fixture = TestBed.createComponent(BodegaTable);
    const fila: Bodega = {
      id: '1',
      codigo: 'BD-000008',
      nombre: 'Principal',
      tipo: 'PT',
      descripcion: '',
      direccion: 'Bogotá',
      responsableId: null,
      estado: true,
      esBodegaPtDefault: true,
    };
    fixture.componentRef.setInput('bodegas', [fila]);
    fixture.detectChanges();
    const vista = fixture.nativeElement as HTMLElement;
    expect(vista.querySelector('.mat-column-codigo')).toBeNull();
    expect(vista.textContent).not.toContain(fila.codigo);
    fixture.componentInstance.applyFilter({ ...filtroMaestroVacio(), busqueda: 'bogota' });
    expect(fixture.componentInstance.dataSource.filteredData).toEqual([fila]);
    fixture.componentInstance.applyFilter({
      ...filtroMaestroVacio(),
      busqueda: 'Predeterminada PT',
      estado: 'inactivos',
    });
    expect(fixture.componentInstance.dataSource.filteredData).toEqual([]);
    fixture.componentInstance.applyFilter({ ...filtroMaestroVacio(), busqueda: fila.codigo });
    expect(fixture.componentInstance.dataSource.filteredData).toEqual([]);
  });
});
