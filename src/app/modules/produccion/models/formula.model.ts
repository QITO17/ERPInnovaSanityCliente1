export interface UnidadFormula {
  id: string;
  codigo?: string;
  nombre: string;
  simbolo?: string;
}

export interface ProductoTerminadoFormula {
  tipoProducto?: 'PT' | 'SE';
  id: string;
  codigo: string;
  nombre: string;
  unidadMedida?: UnidadFormula;
  tieneFormula: boolean;
}

export type TipoComponenteDisponible = 'PRODUCTO' | 'FAMILIA_CARNICA';

export interface ComponenteDisponible {
  tipo: TipoComponenteDisponible;
  id: string;
  codigo?: string;
  nombre: string;
  unidadMedida: UnidadFormula | null;
  unidadBase: UnidadFormula | null;
  unidadesCompatibles: UnidadFormula[];
  disponible: boolean;
  mensaje?: string | null;
}

export interface GrupoComponentes {
  categoriaId?: string | null;
  categoria: string;
  componentes: ComponenteDisponible[];
}

export interface CatalogosFormula {
  productosTerminados: ProductoTerminadoFormula[];
  grupos: GrupoComponentes[];
}

export interface FormulaComponente {
  id: string;
  productoId?: string | null;
  familiaMpCarnicaId?: string | null;
  cantidad: number | string;
  unidadMedidaId: string;
  orden: number;
  producto?: { id: string; codigo: string; nombre: string } | null;
  familiaMpCarnica?: { id: string; nombre: string } | null;
  unidadMedida: UnidadFormula;
}

export interface FormulaProducto {
  id: string;
  productoTerminadoId: string;
  activo: boolean;
  componentes: FormulaComponente[];
}

export interface ComponenteReceta extends ComponenteDisponible {
  cantidad: number;
  unidadSeleccionada: UnidadFormula | null;
}

export interface GuardarFormulaPayload {
  componentes: Array<{
    productoId: string | null;
    familiaMpCarnicaId: string | null;
    cantidad: number;
    unidadMedidaId: string;
  }>;
}
