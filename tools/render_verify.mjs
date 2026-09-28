import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { pathToFileURL } from 'url';

const require = createRequire(import.meta.url);
const canvasLib = require('./.artifact_deps/node_modules/@napi-rs/canvas');
globalThis.DOMMatrix = canvasLib.DOMMatrix;
globalThis.ImageData = canvasLib.ImageData;
globalThis.Path2D = canvasLib.Path2D;

const pdfjsPath = path.resolve('tools/.artifact_deps/node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const pdfjs = await import(pathToFileURL(pdfjsPath).href);
const pdfPath = path.resolve('entregables/Propuesta_facturacion_electronica_e_infraestructura_El_Principe.pdf');
const outDir = path.resolve('tmp/pdfs/facturacion_render');
fs.mkdirSync(outDir, {recursive:true});
const data = new Uint8Array(fs.readFileSync(pdfPath));
const pdf = await pdfjs.getDocument({data, disableWorker:true}).promise;
let totalText = '';
for (let i=1;i<=pdf.numPages;i++) {
  const page = await pdf.getPage(i);
  const viewport = page.getViewport({scale:1.5});
  const canvas = canvasLib.createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
  const ctx = canvas.getContext('2d');
  await page.render({canvasContext:ctx,viewport}).promise;
  fs.writeFileSync(path.join(outDir,`page-${String(i).padStart(2,'0')}.png`),canvas.toBuffer('image/png'));
  const content = await page.getTextContent();
  totalText += content.items.map(x=>x.str).join(' ')+'\n';
}
fs.writeFileSync(path.join(outDir,'extracted.txt'),totalText,'utf8');
console.log(`PAGES=${pdf.numPages}`);
console.log(`TEXT_CHARS=${totalText.length}`);
