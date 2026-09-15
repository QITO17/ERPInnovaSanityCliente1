import { ProductoTableComponent } from './producto-table';

describe('ProductoTableComponent', () => {
  it('usa las relaciones anidadas con los nombres del contrato', () => {
    const component = new ProductoTableComponent();
    const categoria = { id: 'cat-1', codigo: 'CAT', nombre: 'Categoría', estado: true };
    const unidadMedida = { id: 'uni-1', codigo: 'KG', nombre: 'Kilogramo', estado: true };
    const producto = {
      id: 'prod-1',
      codigo: 'P1',
      nombre: 'Producto',
      tipoProducto: 'MP' as const,
      categoriaProducto: categoria,
      unidadMedida,
      estado: true,
    };

    expect(component.obtenerCategoria(producto)).toBe(categoria);
    expect(component.obtenerUnidadMedida(producto)).toBe(unidadMedida);
  });

  it('resuelve categoría y unidad desde los IDs cuando no vienen anidadas', () => {
    const component = new ProductoTableComponent();
    component.categorias = [{ id: 'cat-1', codigo: 'CAT', nombre: 'Categoría', estado: true }];
    component.unidadesMedida = [{ id: 'uni-1', codigo: 'KG', nombre: 'Kilogramo', estado: true }];
    const producto = {
      id: 'prod-1',
      codigo: 'P1',
      nombre: 'Producto',
      tipoProducto: 'MP' as const,
      categoriaProductoId: 'cat-1',
      unidadMedidaId: 'uni-1',
      estado: true,
    };

    expect(component.obtenerCategoria(producto)?.nombre).toBe('Categoría');
    expect(component.obtenerUnidadMedida(producto)?.nombre).toBe('Kilogramo');
  });

  it('muestra una etiqueta clara para cada tipo de producto', () => {
    const component = new ProductoTableComponent();

    expect(component.obtenerTipoProducto('MP')).toBe('Materia prima');
    expect(component.obtenerTipoProducto('INSUMO')).toBe('Insumo');
    expect(component.obtenerTipoProducto('EMPAQUE')).toBe('Material de empaque');
    expect(component.obtenerTipoProducto('PT')).toBe('Producto terminado');
  });
});
