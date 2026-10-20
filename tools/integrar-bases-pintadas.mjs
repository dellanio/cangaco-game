import process from 'node:process';
import console from 'node:console';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {decodePng,encodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
const root=process.argv[2];
if(!root) throw new Error('Informe o diretorio das bases aprovadas');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const write=(p,v)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n');};
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const source=read(path.join(root,'configuracao.json'));
const normal=read('assets/manifest.json');
const piloto=read('assets/depuracao/pintados/manifesto.json');
const cfg={tamanho:source.tamanho,anchor:source.anchor,pe:source.pe,limiar:source.limiar,direcoes:['s','so','o','no','n','ne','l','se'],unidades:[]};
const [quadroW,quadroH]=cfg.tamanho;
for(const u of source.unidades){
 const original=normal.assets.find(a=>a.tipo==='unidade'&&a.id===u.id);
 if(!original||original.tamanho[0]!==quadroW||original.tamanho[1]!==quadroH) throw new Error(u.id+': canvas diferente do consumidor normal');
}
for(const u of source.unidades){
 const id=u.id, base=`assets/base/units/pintados-bases/${id}`, deriv=`assets/sprites/units/pintados-bases/${id}`;
 fs.mkdirSync(base,{recursive:true});fs.mkdirSync(deriv,{recursive:true});
 fs.copyFileSync(path.join(root,u.original),`${base}/original.png`);
 fs.copyFileSync(path.join(root,id,`prompt-${u.attempt}.txt`),`${base}/prompt.txt`);
 for(const ext of ['png','json']) fs.copyFileSync(path.join(root,id,'derivados',`base.${ext}`),`${deriv}/base.${ext}`);
 const original=normal.assets.find(a=>a.tipo==='unidade'&&a.id===id);
 const old=read(`assets/${original.atlas}`), oldPath=path.join('assets',path.dirname(original.atlas),old.meta.image);
 const image=decodePng(fs.readFileSync(oldPath));
 const sheet=decodePng(fs.readFileSync(`${deriv}/base.png`)), directions=read(`${deriv}/base.json`);
 const slots=[];
 for(const [key,q] of Object.entries(old.frames)) if(!key.includes('/parado/')) slots.push([key,q,image]);
 for(const dir of cfg.direcoes) slots.push([`${id}/parado/${dir}/0000`,directions.frames[dir],sheet]);
 const width=cfg.direcoes.length*quadroW,height=Math.ceil(slots.length/cfg.direcoes.length)*quadroH,data=new Uint8Array(width*height*4), frames={};
 slots.forEach(([key,q,img],i)=>{
  const x=i%cfg.direcoes.length*quadroW,y=Math.floor(i/cfg.direcoes.length)*quadroH,f=q.frame;
  if(f.w!==quadroW||f.h!==quadroH) throw new Error(`${key}: tamanho inesperado`);
  for(let row=0;row<quadroH;row++) data.set(img.data.subarray(((f.y+row)*img.width+f.x)*4,((f.y+row)*img.width+f.x+quadroW)*4),((y+row)*width+x)*4);
  frames[key]={...q,frame:{x,y,w:quadroW,h:quadroH}};
 });
 // Repouso estatico: aliases preservam a contagem e o ritmo existentes.
 for(const dir of cfg.direcoes) for(let i=1;i<original.animacoes.parado.quadros;i++) frames[`${id}/parado/${dir}/${String(i).padStart(4,'0')}`]=frames[`${id}/parado/${dir}/0000`];
 const dest='assets/depuracao/pintados/bases';fs.mkdirSync(dest,{recursive:true});
 fs.writeFileSync(`${dest}/${id}.png`,encodePng({width,height,data}));
 write(`${dest}/${id}.json`,{frames,meta:{...old.meta,image:`${id}.png`,size:{w:width,h:height}}});
 const dado={id,usaChapeu:u.usaChapeu,base:`base/units/pintados-bases/${id}/original.png`,sha256:sha(`${base}/original.png`),derivado:`sprites/units/pintados-bases/${id}/base.png`,sha256Derivado:sha(`${deriv}/base.png`),atlasNormal:original.atlas,sha256AtlasNormal:sha(`assets/${original.atlas}`),pngNormal:oldPath.replaceAll('\\','/').replace(/^assets\//,''),sha256PngNormal:sha(oldPath)};
 cfg.unidades.push(dado);write(`${base}/origem.json`,{...dado,aprovacao:'Operador em 2026-10-18; somente bases de repouso',origemExterna:path.join(root,u.original),tentativa:u.attempt});
 const entrada={...original,atlas:`depuracao/pintados/bases/${id}.json`,licenca:'Arte original OpenAI gerada a pedido e aprovada pelo operador; animacoes anteriores preservadas',origem:{base:dado.base,sha256:dado.sha256,nota:'Base pintada somente no repouso. Movimento, trabalho e morte preservados do atlas normal.'}};
 piloto.assets=piloto.assets.filter(a=>a.id!==id);piloto.assets.push(entrada);
}
write(process.argv[3] ?? 'data/civis-pintados-bases.json',cfg);write('assets/depuracao/pintados/manifesto.json',piloto);
console.log('Integradas',cfg.unidades.length,'bases aprovadas, somente repouso.');
