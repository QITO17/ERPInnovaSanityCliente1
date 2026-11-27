import { DocumentoManual, ResultadoManual } from './manuales.model';

const OMITIDAS = new Set([
  'a',
  'al',
  'como',
  'con',
  'de',
  'del',
  'el',
  'en',
  'es',
  'la',
  'las',
  'lo',
  'los',
  'mi',
  'no',
  'para',
  'por',
  'que',
  'se',
  'si',
  'un',
  'una',
  'y',
  'puedo',
  'hacer',
  'necesito',
  'me',
  'mis',
  'esta',
  'estan',
  'quiero',
  'deja',
  'permite',
]);

export function normalizarBusqueda(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function articulosManual(documento: DocumentoManual | null): ResultadoManual[] {
  return (
    documento?.chapters.flatMap((chapter) =>
      chapter.articles.map((article) => ({ article, chapter })),
    ) ?? []
  );
}

export function buscarManuales(
  documento: DocumentoManual | null,
  consulta: string,
  capitulo = '',
): ResultadoManual[] {
  const palabras = normalizarBusqueda(consulta)
    .split(' ')
    .filter((p) => p && !OMITIDAS.has(p))
    .map((p) => {
      if (p.length > 4 && /(?:ar|er|ir)$/.test(p)) return p.slice(0, -1);
      if (p.length > 5 && p.endsWith('es')) return p.slice(0, -2);
      if (p.length > 3 && p.endsWith('s')) return p.slice(0, -1);
      return p;
    });
  return articulosManual(documento)
    .filter(({ chapter }) => !capitulo || chapter.id === capitulo)
    .map((resultado) => {
      const { article, chapter } = resultado;
      const titulo = normalizarBusqueda(article.title);
      const claves = normalizarBusqueda(article.keywords.join(' '));
      const texto = normalizarBusqueda(
        [
          chapter.title,
          article.title,
          article.summary,
          article.before,
          article.result,
          ...article.steps,
          ...article.keywords,
          ...article.faq.flatMap((f) => [f.question, f.answer]),
        ].join(' '),
      );
      const coincide = palabras.every((p) => texto.includes(p));
      const puntos = palabras.reduce(
        (n, p) => n + (titulo.includes(p) ? 5 : claves.includes(p) ? 3 : 1),
        0,
      );
      return { resultado, coincide, puntos };
    })
    .filter((r) => r.coincide)
    .sort((a, b) => b.puntos - a.puntos)
    .map((r) => r.resultado);
}

export function pdfCapitulo(numero: number, id: string): string {
  return `/manuales/capitulo-${String(numero).padStart(2, '0')}-${id}.pdf`;
}

export function capituloDesdeRuta(ruta: string): string | null {
  const path = ruta.split(/[?#]/)[0];
  if (path === '/cargos') return 'maestros';
  const modulo = path.split('/')[1];
  const capitulos: Record<string, string> = {
    administracion: 'administracion',
    maestros: 'maestros',
    calidad: 'calidad',
    recepcion: 'recepcion',
    inventario: 'inventario',
    produccion: 'produccion',
    ventas: 'produccion',
    reportes: 'informes',
  };
  return capitulos[modulo] ?? null;
}
