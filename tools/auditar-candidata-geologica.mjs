import fs from 'node:fs';
import process from 'node:process';
import { pathToFileURL, URL } from 'node:url';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
/** Mede o PNG sem editar um unico pixel. Nao certifica qualidade artistica. */
export function medirCandidataGeologica(a) {
  const boxes={};
  for(const th of [1,128,250]) {
    let x=a.width,y=a.height,xx=-1,yy=-1,area=0,edge=0;
    for(let j=0;j<a.height;j++)for(let i=0;i<a.width;i++){
      if(a.data[(j*a.width+i)*4+3]<th)continue;
      x=Math.min(x,i);y=Math.min(y,j);xx=Math.max(xx,i);yy=Math.max(yy,j);area++;
      if(i===0||j===0||i===a.width-1||j===a.height-1)edge++;
    }
    boxes['alpha'+th]={x,y,w:Math.max(0,xx-x+1),h:Math.max(0,yy-y+1),foot:yy,area,edge};
  }
  let grey=0,total=0;
  for(let i=0;i<a.data.length;i+=4)if(a.data[i+3]>=128){total++;const rgb=a.data.subarray(i,i+3);if(Math.max(...rgb)-Math.min(...rgb)<=35)grey++;}
  return {size:[a.width,a.height],...boxes,greyFraction:total?grey/total:0};
}
export function avaliarCandidataGeologica(m,limites){
  const falhas=[];
  if(m.alpha1.edge>limites.bordaAlfa1Max)falhas.push('alfa residual na borda');
  if(m.alpha128.area===0)falhas.push('sem volume opaco');
  if(m.greyFraction<limites.fracaoCinzaMin)falhas.push('cinza insuficiente');
  return {rasterApto:falhas.length===0,falhas};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const cfg=JSON.parse(fs.readFileSync(new URL('../data/lajedo-cinza-elevado-auditoria.json',import.meta.url),'utf8'));
  const m=medirCandidataGeologica(decodePng(fs.readFileSync(process.argv[2]))),r={...m,...avaliarCandidataGeologica(m,cfg.limites)};
  process.stdout.write(JSON.stringify(r,null,2)+'\n');process.exitCode=r.rasterApto?0:2;
}
