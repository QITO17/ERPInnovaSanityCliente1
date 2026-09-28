import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require=createRequire(import.meta.url);
const {createCanvas,loadImage}=require('./.artifact_deps/node_modules/@napi-rs/canvas');
const dir=path.resolve('tmp/pdfs/facturacion_render');
const files=fs.readdirSync(dir).filter(x=>/^page-\d+\.png$/.test(x)).sort();
const cols=4, thumbW=306, thumbH=396, gap=16, label=24;
const rows=Math.ceil(files.length/cols);
const canvas=createCanvas(cols*(thumbW+gap)+gap,rows*(thumbH+label+gap)+gap);
const ctx=canvas.getContext('2d');ctx.fillStyle='#d8d8d8';ctx.fillRect(0,0,canvas.width,canvas.height);
for(let i=0;i<files.length;i++){
  const img=await loadImage(path.join(dir,files[i]));const x=gap+(i%cols)*(thumbW+gap),y=gap+Math.floor(i/cols)*(thumbH+label+gap);
  ctx.fillStyle='white';ctx.fillRect(x,y,thumbW,thumbH);ctx.drawImage(img,x,y,thumbW,thumbH);
  ctx.fillStyle='#222';ctx.font='16px Arial';ctx.fillText(`Página ${i+1}`,x,y+thumbH+18);
}
fs.writeFileSync(path.join(dir,'contact-sheet.png'),canvas.toBuffer('image/png'));
