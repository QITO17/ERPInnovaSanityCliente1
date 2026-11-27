export function mil(valor: unknown): bigint | null {
  if (valor === null || valor === undefined || !/^-?\d+(\.\d{1,3})?$/.test(String(valor)))
    return null;
  const s = String(valor);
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
export function tipoDcto(tipo: unknown): string {
  const codigo = String(tipo ?? '')
    .trim()
    .toUpperCase();
  const etiquetas: Record<string, string> = {
    AJN: 'AJN — Entrada por ajuste',
    AJS: 'AJS — Salida por ajuste',
    TRN: 'TRN — Entrada por traslado',
    TRS: 'TRS — Salida por traslado',
    EN: 'EN — Entrada por recepción',
  };
  return etiquetas[codigo] ?? (codigo || '—');
}
