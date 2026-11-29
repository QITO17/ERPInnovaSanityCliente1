export type TipoBusqueda = 'pedido' | 'despacho' | 'ot' | 'pt' | 'mp' | 'recepcion';
export type Fila = Record<string, string | number | boolean | null>;

export interface Criterios {
  tipo: TipoBusqueda;
  valor: string;
  producto: string;
  lote: string;
}

export interface PaginaBloque {
  filas: Fila[];
  pagina: number;
  hayMas: boolean;
}

export interface ResultadoTrazabilidad {
  origen: Fila;
  bloques: string[];
  [nombre: string]: Fila | string[] | PaginaBloque | null;
}

export interface Sugerencia {
  valor: string;
  etiqueta: string;
}

export interface DefinicionBloque {
  id: string;
  titulo: string;
  descripcion: string;
  columnas: string[];
}

export const BLOQUES: DefinicionBloque[] = [
  {
    id: 'recepcion',
    titulo: 'Recepciones y proveedores',
    descripcion: 'Recepciones documentadas y controles disponibles del producto y lote.',
    columnas: [
      'recepcion',
      'fecha',
      'proveedor',
      'producto_codigo',
      'producto',
      'lote',
      'lote_proveedor',
      'cantidad_recibida',
      'unidad',
      'fecha_vencimiento',
      'bodega',
      'estado',
      'resultado',
      'observaciones',
      'temperaturas',
      'certificado_calidad',
      'plagas',
      'rotulado_correcto',
      'condiciones_embalaje',
      'apariencia_color_textura',
      'empaque_embalaje',
      'olor',
    ],
  },
  {
    id: 'inventario',
    titulo: 'Inventario',
    descripcion:
      'Movimientos del producto y lote consultado y documentos vinculados a las órdenes OP/OS.',
    columnas: [
      'tipo_documento',
      'documento',
      'fecha',
      'producto_codigo',
      'producto',
      'lote',
      'cantidad',
      'unidad',
      'sentido',
      'bodega',
      'estado',
      'origen',
      'referencia_origen',
    ],
  },
  {
    id: 'produccion',
    titulo: 'Órdenes OP/OS y lotes PT/SE',
    descripcion: 'Órdenes vinculadas por movimientos reales y resultados registrados.',
    columnas: [
      'ot',
      'tipo_orden',
      'estado',
      'fecha',
      'producto_codigo',
      'producto',
      'cantidad_planeada',
      'cantidad_producida',
      'unidad',
      'lote',
      'fecha_vencimiento',
      'fecha_inicio',
      'fecha_finalizacion',
      'bodega',
    ],
  },
  {
    id: 'parciales',
    titulo: 'Parciales producidos',
    descripcion: 'Cada parcial conserva su salida de PEP y la entrada de PT o la ES de semielaborado.',
    columnas: [
      'ot',
      'fecha',
      'producto_codigo',
      'producto',
      'lote',
      'cantidad',
      'unidad',
      'usuario',
      'salida_pep',
      'entrada_pt',
    ],
  },
  {
    id: 'materiasPrimas',
    titulo: 'Materias primas de las órdenes OP/OS',
    descripcion:
      'Cantidades por documento y etapa. El envío a PEP y el consumo son eventos distintos; no se suman como consumo. Las mermas se consultan por orden OP/OS y producto porque no guardan lote.',
    columnas: [
      'ot',
      'producto_codigo',
      'producto',
      'lote',
      'etapa',
      'cantidad',
      'unidad',
      'sentido',
      'bodega',
      'documento',
      'fecha',
    ],
  },
  {
    id: 'solicitudes',
    titulo: 'Adicionales y devoluciones',
    descripcion:
      'Solicitudes de las órdenes OP/OS relacionadas, incluidos los estados sin movimiento aplicado.',
    columnas: [
      'ot',
      'tipo',
      'producto_codigo',
      'producto',
      'lote',
      'cantidad',
      'unidad',
      'motivo',
      'solicitante',
      'aprobador',
      'fecha',
      'fecha_aprobacion',
      'estado',
      'bodega_origen',
      'bodega_destino',
      'observacion',
    ],
  },
  {
    id: 'mermas',
    titulo: 'Mermas',
    descripcion:
      'Mermas registradas por orden OP/OS y producto. No existe atribución documental a un lote específico.',
    columnas: [
      'ot',
      'tipo',
      'producto_codigo',
      'producto',
      'cantidad',
      'unidad',
      'motivo',
      'observacion',
      'usuario',
      'fecha',
    ],
  },
  {
    id: 'calidad',
    titulo: 'Calidad y PCC',
    descripcion:
      'Inspecciones por orden OP/OS o por producto y lote. El resultado muestra las desviaciones registradas, cuando existen.',
    columnas: [
      'formato',
      'nombre_formato',
      'version',
      'fecha',
      'responsable',
      'estado',
      'resultado',
      'acciones_correctivas',
      'observaciones',
      'ot',
      'producto_codigo',
      'producto',
      'lote',
    ],
  },
  {
    id: 'ventas',
    titulo: 'Pedidos y clientes',
    descripcion:
      'Clientes finales vinculados a los lotes despachados. Un pedido sin despacho no determina una orden OP/OS.',
    columnas: [
      'pedido',
      'cliente',
      'fecha',
      'producto_codigo',
      'producto',
      'cantidad',
      'unidad',
      'estado',
    ],
  },
  {
    id: 'despachos',
    titulo: 'Despachos',
    descripcion:
      'Distribución histórica por lote y bodega; se identifica por su documento SA. El flujo actual no registra vehículo.',
    columnas: [
      'despacho',
      'fecha',
      'pedido',
      'cliente',
      'vehiculo',
      'producto_codigo',
      'producto',
      'lote',
      'cantidad',
      'unidad',
      'bodega',
      'movimiento_sa',
    ],
  },
];

export const ETIQUETAS: Record<string, string> = {
  producto_codigo: 'Código producto',
  cantidad_recibida: 'Cantidad recibida',
  cantidad_planeada: 'Cantidad planeada',
  cantidad_producida: 'Cantidad producida',
  fecha_vencimiento: 'Vencimiento',
  fecha_inicio: 'Inicio',
  fecha_finalizacion: 'Finalización',
  fecha_aprobacion: 'Fecha aprobación',
  referencia_origen: 'Referencia origen',
  salida_pep: 'Salida PEP',
  entrada_pt: 'Entrada PT / SE',
  movimiento_sa: 'Movimiento SA',
  tipo_orden: 'Tipo de orden',
  ot: 'Orden OP/OS',
};
