import fs from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { argv } from 'node:process';
import { decodePng, encodePng } from '../../../../../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
const root = new URL('./', import.meta.url);
const registro = JSON.parse(fs.readFileSync(new URL('registro.json', root)));
const a = decodePng(fs.readFileSync(new URL('presente-original-2.png', root)));
const destino = argv[2];
if (!destino) throw Error('Informe um diretorio de saida; nenhuma fonte e sobrescrita');
fs.mkdirSync(destino, { recursive: true });
for (const f of [1, 2]) {
 const width=1024*f,height=1152*f,out={width,height,data:new Uint8Array(width*height*4)};
 const s=registro.best.s*f,tx=registro.best.tx*f,ty=registro.best.ty*f;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const sx=(x+.5-tx)/s-.5,sy=(y+.5-ty)/s-.5;if(sx<0||sy<0||sx>a.width-1||sy>a.height-1)continue;
  const ix=Math.floor(sx),iy=Math.floor(sy),dx=sx-ix,dy=sy-iy,v=[0,0,0,0];
  for(const[xx,wx]of[[ix,1-dx],[Math.min(ix+1,a.width-1),dx]])for(const[yy,wy]of[[iy,1-dy],[Math.min(iy+1,a.height-1),dy]]){
   const p=(yy*a.width+xx)*4,al=a.data[p+3]/255,w=wx*wy;for(let c=0;c<3;c++)v[c]+=a.data[p+c]*al*w;v[3]+=al*w;
  }
  if(v[3])out.data.set([...v.slice(0,3).map(c=>Math.round(c/v[3])),Math.round(v[3]*255)],(y*width+x)*4);
 }
 const target=resolve(destino,f===1?'presente.png':'presente-master-2x.png');
 if(target===fileURLToPath(new URL('presente-original-2.png',root)))throw Error('Fonte protegida');
 fs.writeFileSync(target,encodePng(out));
}
