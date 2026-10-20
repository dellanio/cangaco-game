// I-ARTE-CARGAS-PINTADAS: so recorta, reduz e registra raster nativo existente.
import {readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import process from 'node:process';
import console from 'node:console';
import {decodePng,encodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
const cfg=JSON.parse(readFileSync('data/cargas-pintadas-piloto.json','utf8'));
const antigoCfg=JSON.parse(readFileSync('data/civis-pintados-piloto.json','utf8'));
const base='assets/base/mercadorias/pintadas-piloto';
const destino='assets/depuracao/pintados';
const hash=(b)=>createHash('sha256').update(b).digest('hex');
const vazio=(width,height)=>({width,height,data:new Uint8Array(width*height*4)});
const lerJson=(p)=>JSON.parse(readFileSync(p,'utf8'));
const salvarJson=(p,x)=>writeFileSync(p,JSON.stringify(x,null,2)+'\n');
function lerOriginal(path,sha){const b=readFileSync(path);if(hash(b)!==sha)throw new Error('Original divergiu: '+path);return decodePng(b);}
function colar(out,img,x,y){if(x<0||y<0||x+img.width>out.width||y+img.height>out.height)throw new Error('Sprite nao cabe');for(let r=0;r<img.height;r++)out.data.set(img.data.subarray(r*img.width*4,(r+1)*img.width*4),((y+r)*out.width+x)*4);}
function caixa(img,x0=0,y0=0,x1=img.width-1,y1=img.height-1){let a=img.width,b=img.height,c=-1,d=-1;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(img.data[(y*img.width+x)*4+3]>=cfg.icones.alfa){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y);}if(c<a)throw new Error('Recorte vazio');return{x:a,y:b,w:c-a+1,h:d-b+1};}
function recortar(img,q){const out=vazio(q.w,q.h);for(let y=0;y<q.h;y++)out.data.set(img.data.subarray(((q.y+y)*img.width+q.x)*4,((q.y+y)*img.width+q.x+q.w)*4),y*q.w*4);return out;}
// Area averaging em alfa premultiplicado: reducao sem sintetizar detalhes nem pintar pixels.
function reduzir(img,w,h){const out=vazio(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const x0=x*img.width/w,x1=(x+1)*img.width/w,y0=y*img.height/h,y1=(y+1)*img.height/h,s=[0,0,0,0];let area=0;for(let sy=Math.floor(y0);sy<Math.ceil(y1);sy++)for(let sx=Math.floor(x0);sx<Math.ceil(x1);sx++){const peso=(Math.min(x1,sx+1)-Math.max(x0,sx))*(Math.min(y1,sy+1)-Math.max(y0,sy)),i=(sy*img.width+sx)*4,a=img.data[i+3]/255;area+=peso;for(let k=0;k<3;k++)s[k]+=img.data[i+k]*a*peso;s[3]+=a*peso;}const i=(y*w+x)*4;for(let k=0;k<3;k++)out.data[i+k]=s[3]?Math.round(s[k]/s[3]):0;out.data[i+3]=Math.round(255*s[3]/area);}return out;}
// Segmentacao de componentes evita cortar um objeto que cruza a divisoria nominal da prancha.
function separar(img,cat){const n=img.width*img.height,labels=new Int32Array(n),grupos=[-1],pilha=new Int32Array(n);let next=0;for(let p=0;p<n;p++){if(labels[p]||img.data[p*4+3]<cfg.icones.alfa)continue;const label=++next;let total=0,sx=0,sy=0,top=0;labels[p]=label;pilha[top++]=p;while(top){const q=pilha[--top],x=q%img.width,y=Math.floor(q/img.width);total++;sx+=x;sy+=y;for(const v of [x>0?q-1:-1,x<img.width-1?q+1:-1,y>0?q-img.width:-1,y<img.height-1?q+img.width:-1])if(v>=0&&!labels[v]&&img.data[v*4+3]>=cfg.icones.alfa){labels[v]=label;pilha[top++]=v;}}const col=Math.min(cat.colunas-1,Math.floor(sx/total/img.width*cat.colunas)),row=Math.min(cat.linhas-1,Math.floor(sy/total/img.height*cat.linhas));grupos[label]=total>=cfg.icones.minimoComponente?row*cat.colunas+col:-1;}
 const out=cat.ids.map(()=>vazio(img.width,img.height));
 for(let p=0;p<n;p++){const alpha=img.data[p*4+3];if(!alpha)continue;let group=grupos[labels[p]]??-1;if(!labels[p]){const x=p%img.width,y=Math.floor(p/img.width);let best=Infinity;for(let dy=-cfg.icones.raioDaBorda;dy<=cfg.icones.raioDaBorda;dy++)for(let dx=-cfg.icones.raioDaBorda;dx<=cfg.icones.raioDaBorda;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=img.width||yy>=img.height)continue;const g=grupos[labels[yy*img.width+xx]]??-1,dist=dx*dx+dy*dy;if(g>=0&&dist<best){best=dist;group=g;}}}if(group>=0&&out[group])out[group].data.set(img.data.subarray(p*4,p*4+4),p*4);}
 return out.map((image)=>({image,caixa:caixa(image)}));}
mkdirSync(base,{recursive:true});mkdirSync(destino+'/mercadorias',{recursive:true});
const antes='assets/base/units/pintados-piloto/antes-da-carga-sem-bolsa';
if(!existsSync(antes)){mkdirSync(antes,{recursive:true});for(const f of ['serf.png','serf.json'])copyFileSync(destino+'/'+f,antes+'/'+f);
 const nomes=['assets/manifest.json','assets/sprites/units/serf/serf.png','assets/sprites/units/serf/serf.json','assets/sprites/units/laborer/laborer.png','assets/sprites/units/laborer/laborer.json',destino+'/laborer.png',destino+'/laborer.json'];
 salvarJson(antes+'/preservacao.json',Object.fromEntries(nomes.map((p)=>[p,hash(readFileSync(p))])));}
execFileSync(process.execPath,['tools/derivar-civis-pintados.mjs'],{stdio:'inherit'});
const atlas=lerJson(destino+'/serf.json'),img=decodePng(readFileSync(destino+'/serf.png')),source=lerOriginal('assets/'+cfg.serf.arquivo,cfg.serf.sha256);
const registro=lerJson('assets/base/units/pintados-piloto/derivacao.json'),escala=registro.serf.escala;
const poses=cfg.serf.linhas.map(([y0,y1])=>antigoCfg.direcoes.map((_,col)=>{const q=caixa(source,Math.floor(col*source.width/8),y0,Math.floor((col+1)*source.width/8)-1,y1),r=reduzir(recortar(source,q),Math.round(q.w*escala),Math.round(q.h*escala)),out=vazio(64,96);colar(out,r,Math.round((64-r.width)/2),cfg.serf.pe-r.height+1);return out;}));
let quantidade=Object.keys(atlas.frames).length;
const novaAltura=Math.ceil((quantidade+antigoCfg.direcoes.length)/antigoCfg.porLinha)*96;
const out=vazio(img.width,novaAltura);colar(out,img,0,0);
for(const [c,dir]of antigoCfg.direcoes.entries()){
 for(const [i,linha]of cfg.serf.sequencia.entries()){const q=atlas.frames['serf/carregando/'+dir+'/'+String(i).padStart(4,'0')];colar(out,poses[linha][c],q.frame.x,q.frame.y);}
 const nome='serf/carregando_parado/'+dir+'/0000',x=quantidade%antigoCfg.porLinha*64,y=Math.floor(quantidade/antigoCfg.porLinha)*96;
 colar(out,poses[cfg.serf.parado[0]][c],x,y);atlas.frames[nome]={frame:{x,y,w:64,h:96},rotated:false,trimmed:false,spriteSourceSize:{x:0,y:0,w:64,h:96},sourceSize:{w:64,h:96}};quantidade++;}
atlas.meta.size.h=novaAltura;writeFileSync(destino+'/serf.png',encodePng(out));salvarJson(destino+'/serf.json',atlas);
const manifesto=lerJson(destino+'/manifesto.json'),entrada=manifesto.assets.find(a=>a.id==='serf');
entrada.animacoes.carregando_parado={quadros:1,fps:1,laco:true};entrada.origem.cargaSemBolsa={base:cfg.serf.arquivo,geracao:cfg.serf.geracao,sha256:cfg.serf.sha256};
entrada.origem.nota='I-ARTE-CARGAS-PINTADAS: carga sem bolsa gerada separadamente; parado/andar e morte preservados. A mercadoria real e desenhada pelo render.';
salvarJson(destino+'/manifesto.json',manifesto);registro.serf.quadros=quantidade;registro.serf.atlas=[out.width,out.height];registro.serf.cargaSemBolsa=entrada.origem.cargaSemBolsa;salvarJson('assets/base/units/pintados-piloto/derivacao.json',registro);
const produtos={assets:[],icones:{mercadorias:{}}},medidas={};
for(const cat of cfg.icones.categorias){const arquivo='base/mercadorias/pintadas-piloto/'+cat.id+'-original.png',orig=lerOriginal('assets/'+arquivo,cat.sha256),objetos=separar(orig,cat);
 for(const [i,id]of cat.ids.entries()){const {image,caixa:q}=objetos[i],esc=Math.min((cfg.icones.tamanho-2*cfg.icones.margem)/q.w,(cfg.icones.tamanho-2*cfg.icones.margem)/q.h),r=reduzir(recortar(image,q),Math.round(q.w*esc),Math.round(q.h*esc)),derivado=vazio(cfg.icones.tamanho,cfg.icones.tamanho);
 colar(derivado,r,Math.floor((derivado.width-r.width)/2),Math.floor((derivado.height-r.height)/2));
 const png='depuracao/pintados/mercadorias/'+id+'.png',origem={base:arquivo,semente:cat.geracao,nota:'Recorte nativo '+i+' de '+cat.id+'; SHA256 original '+cat.sha256+'; sem arte de1998.'},licenca='Arte original gerada pela ferramenta nativa OpenAI a pedido do operador; piloto pintado.';
 writeFileSync('assets/'+png,encodePng(derivado));produtos.assets.push({id,tipo:'pilha',footprint:[1,1],tamanho:[64,64],anchor:[0.5,1],estados:{unidade:png},licenca,origem});produtos.icones.mercadorias[id]={arquivo:png,tamanho:[64,64],licenca,origem};medidas[id]={categoria:cat.id,caixaOriginal:q,caixaDerivada:caixa(derivado),sha256:hash(readFileSync('assets/'+png))};}}
salvarJson(destino+'/mercadorias/manifesto.json',produtos);salvarJson(base+'/derivacao.json',medidas);
console.log('Cargas pintadas: '+produtos.assets.length+' mercadorias; serf '+quantidade+' quadros/aliases.');
