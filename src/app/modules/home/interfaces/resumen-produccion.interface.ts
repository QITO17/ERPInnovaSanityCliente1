export interface TotalesOrdenes {
  OP: number;
  OS: number;
  total: number;
}

export interface ResumenProduccion {
  anio: number;
  mes: number;
  registradas: TotalesOrdenes;
  enProduccion: TotalesOrdenes;
  terminadas: TotalesOrdenes;
  primerAnio: number;
}
