import console from 'node:console';
/** Derivacao dos PNGs fornecidos pelo operador; nenhuma pose e sintetizada. */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { decodePng, encodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
const cfg=JSON.parse(fs.readFileSync('data/obreiro-spritecook-pintado.json'));
const root='assets/base/units/obreiro-spritecook-pintado/',dest='assets/sprites/units/obreiro-spritecook-pintado/';
const sha=b=>createHash('sha256').update(b).digest('hex');
const empty=(width,height)=>({width,height,data:new Uint8Array(width*height*4)});
function box(img){let x0=img.width,y0=img.height,x1=-1,y1=-1;for(let y=0;y<img.height;y++)for(let x=0;x<img.width;x++)if(img.data[(y*img.width+x)*4+3]>=cfg.alfa){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}if(x1<0)throw Error('Fonte vazia');return{x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1}}
function crop(img,x,y,w,h){const p=empty(w,h);for(let r=0;r<h;r++)p.data.set(img.data.subarray(((y+r)*img.width+x)*4,((y+r)*img.width+x+w)*4),r*w*4);return p}
function read(name){const bytes=fs.readFileSync(root+name+'.png');if(sha(bytes)!==cfg.fontes[name+'.png'])throw Error('Fonte mudou:'+name);return decodePng(bytes)}
function frames(name){const img=read(name);if(img.width!==img.height*cfg.quadros)throw Error('Folha nao e8x1:'+name);return Array.from({length:cfg.quadros},(_,i)=>crop(img,i*img.height,0,img.height,img.height))}
// Media de area em alfa premultiplicado: reducao uniforme, sem pintar ou limpar canais.
function resize(img,scale){const w=Math.round(img.width*scale),h=Math.round(img.height*scale),p=empty(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const x0=x/scale,x1=Math.min(img.width,(x+1)/scale),y0=y/scale,y1=Math.min(img.height,(y+1)/scale),s=[0,0,0,0];let weight=0;for(let yy=Math.floor(y0);yy<Math.ceil(y1);yy++)for(let xx=Math.floor(x0);xx<Math.ceil(x1);xx++){if(xx>=img.width||yy>=img.height)continue;const a=(Math.min(x1,xx+1)-Math.max(x0,xx))*(Math.min(y1,yy+1)-Math.max(y0,yy)),i=(yy*img.width+xx)*4,alpha=img.data[i+3]/255;for(let c=0;c<3;c++)s[c]+=img.data[i+c]*alpha*a;s[3]+=alpha*a;weight+=a}const i=(y*w+x)*4;for(let c=0;c<3;c++)p.data[i+c]=s[3]?Math.round(s[c]/s[3]):0;p.data[i+3]=Math.round(s[3]/weight*255)}return p}
function support(img){const b=box(img),ys=b.y0+b.h*cfg.apoioFracao;let sum=0,n=0;for(let y=Math.ceil(ys);y<=b.y1;y++)for(let x=0;x<img.width;x++)if(img.data[(y*img.width+x)*4+3]>=cfg.alfa){sum+=x;n++}return sum/n}
function place(img,scale,cx,k){const small=resize(img,scale*k),b=box(small),out=empty(cfg.frame[0]*k,cfg.frame[1]*k),ox=Math.round(cfg.frame[0]*k/2-cx*scale*k),oy=cfg.pe*k-b.y1;for(let y=0;y<small.height;y++)for(let x=0;x<small.width;x++){const xx=ox+x,yy=oy+y,i=(y*small.width+x)*4;if(xx<0||yy<0||xx>=out.width||yy>=out.height){if(small.data[i+3]>=cfg.alfa)throw Error('Recorte opaco fora do canvas');continue}out.data.set(small.data.subarray(i,i+4),(yy*out.width+xx)*4)}return out}
const entries=[],measurements=[];
for(const[dir,d]of Object.entries(cfg.direcoes)){
 const idle=read(d.idle),idleScale=cfg.altura/box(idle).h;
 entries.push({key:`laborer/parado/${dir}/0000`,img:place(idle,idleScale,support(idle),1),master:place(idle,idleScale,support(idle),2),source:d.idle,index:0});
 for(const action of['andar',...cfg.acoes]){const name=action==='andar'?d.walk:action+'_'+dir,seq=frames(name),bounds=seq.map(box),height=action==='andar'?Math.max(...bounds.map(b=>b.y1))-Math.min(...bounds.map(b=>b.y0))+1:bounds[0].h,scale=cfg.altura/height,cx=seq.map(support).sort((a,b)=>a-b)[Math.floor(seq.length/2)];for(const[i,frame]of seq.entries()){const img=place(frame,scale,cx,1);entries.push({key:`laborer/${action}/${dir}/${String(i).padStart(4,'0')}`,img,master:place(frame,scale,cx,2),source:name,index:i});measurements.push({action,dir,index:i,foot:box(img).y1,support:support(img),sourceBox:bounds[i],scale,cx})}}
}
// O alias generico e um ciclo real de martelar, nao uma pose repetida.
for(const e of [...entries].filter(e=>e.key.includes('/martelar/')))entries.push({...e,key:e.key.replace('/martelar/','/trabalhar/')});
// Morte legada preservada explicitamente enquanto nao houver fonte nova aceita.
const legacy=JSON.parse(fs.readFileSync('assets/depuracao/pintados/laborer.json')),old=decodePng(fs.readFileSync('assets/depuracao/pintados/laborer.png'));
for(const[key,e]of Object.entries(legacy.frames))if(key.includes('/morrer/')){const q=e.frame,img=crop(old,q.x,q.y,q.w,q.h);entries.push({key,img,master:resize(img,2),source:'legado',index:0})}
fs.mkdirSync(dest,{recursive:true});const atlas={},cols=cfg.colunasAtlas,rows=Math.ceil(entries.length/cols);
for(const k of[1,2]){const image=empty(cfg.frame[0]*cols*k,cfg.frame[1]*rows*k);for(const[i,e]of entries.entries()){const img=k===1?e.img:e.master,x=(i%cols)*cfg.frame[0]*k,y=Math.floor(i/cols)*cfg.frame[1]*k;for(let r=0;r<img.height;r++)image.data.set(img.data.subarray(r*img.width*4,(r+1)*img.width*4),((y+r)*image.width+x)*4);if(k===1)atlas[e.key]={frame:{x,y,w:cfg.frame[0],h:cfg.frame[1]},rotated:false,trimmed:false,spriteSourceSize:{x:0,y:0,w:cfg.frame[0],h:cfg.frame[1]},sourceSize:{w:cfg.frame[0],h:cfg.frame[1]}}}fs.writeFileSync(k===1?dest+'laborer.png':root+'master.png',encodePng(image))}
fs.writeFileSync(dest+'laborer.json',JSON.stringify({frames:atlas,meta:{image:'laborer.png',size:{w:cfg.frame[0]*cols,h:cfg.frame[1]*rows},scale:'1'}},null,2));
const manifest=JSON.parse(fs.readFileSync('assets/depuracao/pintados/manifesto.json')),entry=globalThis.structuredClone(manifest.assets.find(e=>e.id==='laborer'));
entry.atlas='sprites/units/obreiro-spritecook-pintado/laborer.json';entry.animacoes.parado.quadros=1;entry.animacoes.parado.fps=1;entry.licenca='Fontes SpriteCook fornecidas pelo operador licenciado; registro de origem preservado';entry.origem={base:'base/units/obreiro-spritecook-pintado/base.png',semente:'SpriteCook:b3d063f4-e420-4e4b-87d0-f465ae438a02',nota:'Novo estilo enviado pelo operador;cinco vistas canonicas+espelhos;andar e oficios8quadros reais;morte ainda legada explicitamente identificada'};
fs.writeFileSync(dest+'manifesto.json',JSON.stringify({assets:[entry]},null,2));
fs.writeFileSync(root+'derivacao.json',JSON.stringify({config:'data/obreiro-spritecook-pintado.json',fontes:cfg.fontes,quadros:entries.map(({key,source,index})=>({key,source,index})),medidas:measurements,atlasSha256:sha(fs.readFileSync(dest+'laborer.png')),jsonSha256:sha(fs.readFileSync(dest+'laborer.json')),masterSha256:sha(fs.readFileSync(root+'master.png'))},null,2));
console.log(JSON.stringify({frames:entries.length,dimensions:[cfg.frame[0]*cols,cfg.frame[1]*rows],support:cfg.acoes.map(action=>({action,direcoes:Object.keys(cfg.direcoes).map(dir=>{const v=measurements.filter(m=>m.action===action&&m.dir===dir).map(m=>m.support);return{dir,variation:Math.max(...v)-Math.min(...v)}})}))}));
