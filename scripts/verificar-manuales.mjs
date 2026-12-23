import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../public/manuales/', import.meta.url));
const raw = await readFile(resolve(root, 'contenido.json'));
const document = JSON.parse(raw);
const manifest = JSON.parse(await readFile(resolve(root, 'manifiesto.json'), 'utf8'));
const hash = (value) => createHash('sha256').update(value).digest('hex');
const normalizarSaltos = (value) => Buffer.from(value.toString('utf8').replace(/\r\n/g, '\n'));
const ensure = (value, message) => {
  if (!value) throw new Error(message);
};
ensure(
  hash(normalizarSaltos(raw)) === manifest.sourceSha256,
  'El contenido cambió: vuelve a generar los PDF de manuales.',
);
ensure(document.version === manifest.version, 'La versión del contenido y los PDF no coincide.');
const ids = new Set();
const chapters = new Set();
const articles = document.chapters.flatMap((chapter) => chapter.articles);
for (const [index, chapter] of document.chapters.entries()) {
  ensure(
    chapter.number === index + 1 && !chapters.has(chapter.id),
    'El orden o los identificadores de capítulos no son válidos.',
  );
  chapters.add(chapter.id);
  for (const article of chapter.articles) {
    ensure(!ids.has(article.id), `Guía repetida: ${article.id}`);
    ensure(
      article.steps.length > 0 && article.faq.length > 0,
      `Faltan instrucciones: ${article.id}`,
    );
    ensure(
      article.route.startsWith('/') && !article.route.startsWith('//'),
      `Ruta no válida: ${article.id}`,
    );
    ids.add(article.id);
  }
}
for (const article of articles) {
  ensure(
    article.related.every((id) => ids.has(id)),
    `Una guía relacionada no existe: ${article.id}`,
  );
}
const expected = [
  'manual-usuario.pdf',
  ...document.chapters.map((c) => `capitulo-${String(c.number).padStart(2, '0')}-${c.id}.pdf`),
];
ensure(manifest.documents.length === expected.length, 'Faltan PDF del manual.');
for (const name of expected) {
  const record = manifest.documents.find((d) => d.file === name);
  ensure(record, `No se registró ${name}`);
  const pdf = await readFile(resolve(root, name));
  ensure(
    pdf.subarray(0, 5).toString() === '%PDF-' && hash(pdf) === record.sha256,
    `PDF desactualizado o inválido: ${name}`,
  );
}
console.log(
  `Manuales verificados: ${chapters.size} capítulos, ${articles.length} guías y ${expected.length} PDF sincronizados.`,
);
