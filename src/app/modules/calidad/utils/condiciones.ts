import { CondicionRegla } from '../models/calidad.models';

export function describirCondicion(c?: Partial<CondicionRegla> | null): string {
  if (!c?.operador) return 'Sin condición configurada';
  const etiquetas: Record<string, string> = {
    IGUAL: 'Es igual a',
    DIFERENTE: 'Es diferente de',
    MAYOR_QUE: 'Es mayor que',
    MAYOR_IGUAL: 'Es mayor o igual que',
    MENOR_QUE: 'Es menor que',
    MENOR_IGUAL: 'Es menor o igual que',
    ENTRE: 'Está entre',
    FUERA_DE_RANGO: 'Está fuera del rango',
    EN_LISTA: 'Está en la lista',
    NO_EN_LISTA: 'No está en la lista',
    VACIO: 'Está vacío',
    NO_VACIO: 'Tiene un valor',
  };
  const etiqueta = etiquetas[c.operador] ?? 'Condición sin descripción';
  const valor = (v?: string | null) => (v === 'true' ? 'Sí' : v === 'false' ? 'No' : (v ?? '—'));
  if (['VACIO', 'NO_VACIO'].includes(c.operador)) return etiqueta;
  if (['ENTRE', 'FUERA_DE_RANGO'].includes(c.operador))
    return `${etiqueta} ${valor(c.valor1)} y ${valor(c.valor2)}`;
  return `${etiqueta} ${valor(c.valor1)}`;
}
