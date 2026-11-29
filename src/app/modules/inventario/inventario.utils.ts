export function mil(valor: unknown): bigint | null {
  const s = cantidadSinCeros(valor);
  if (valor === null || valor === undefined || !/^-?\d+(\.\d{1,3})?$/.test(s)) return null;
  const [ent, dec = ''] = s.replace('-', '').split('.');
  return (BigInt(ent) * 1000n + BigInt(dec.padEnd(3, '0'))) * (s.startsWith('-') ? -1n : 1n);
}
export function decimal(valor: bigint): string {
  const n = valor < 0n ? -valor : valor;
  return `${valor < 0n ? '-' : ''}${n / 1000n}.${String(n % 1000n).padStart(3, '0')}`;
}
export function cantidadSinCeros(valor: unknown): string {
  if (valor === null || valor === undefined || valor === '') return '';
  return String(valor).replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1');
}

export function cantidadFisica(existencia: {
  inventarioFisico?: string | null;
  inventarioDisponible: string | null;
}): string | null {
  return existencia.inventarioFisico !== undefined
    ? existencia.inventarioFisico
    : existencia.inventarioDisponible;
}
export function tipoDcto(tipo: unknown): string {
  const codigo = String(tipo ?? '')
    .trim()
    .toUpperCase();
  const etiquetas: Record<string, string> = {
    ES: 'ES — Entrada de semielaborado',
    AJN: 'AJN — Entrada por ajuste',
    AJS: 'AJS — Salida por ajuste',
    TRN: 'TRN — Entrada por traslado',
    TRS: 'TRS — Salida por traslado',
    EN: 'EN — Entrada por recepción',
  };
  return etiquetas[codigo] ?? (codigo || '—');
}
