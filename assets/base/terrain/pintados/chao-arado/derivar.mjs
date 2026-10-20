import console from 'node:console';import process from 'node:process';
import fs from 'node:fs';import{createHash}from'node:crypto';import{URL}from'node:url';
import{decodePng,encodePng}from'../../../../../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
const cfg=JSON.parse(fs.readFileSync(new URL('configuracao.json',import.meta.url),'utf8'));
const read=p=>fs.readFileSync(new URL(p,import.meta.url)),write=(p,b)=>fs.writeFileSync(new URL(p,import.meta.url),b);
const fonte=decodePng(read(cfg.fonte));
function reduzir(a,n){const o={width:n,height:n,data:new Uint8Array(n*n*4)};for(let y=0;y<n;y++)for(let x=0;x<n;x++){const sx0=x*a.width/n,sx1=(x+1)*a.width/n,sy0=y*a.height/n,sy1=(y+1)*a.height/n,s=[0,0,0,0];let peso=0;for(let sy=Math.floor(sy0);sy<Math.ceil(sy1);sy++)for(let sx=Math.floor(sx0);sx<Math.ceil(sx1);sx++){const w=(Math.min(sx+1,sx1)-Math.max(sx,sx0))*(Math.min(sy+1,sy1)-Math.max(sy,sy0));for(let k=0;k<4;k++)s[k]+=a.data[(sy*a.width+sx)*4+k]*w;peso+=w;}for(let k=0;k<4;k++)o.data[(y*n+x)*4+k]=Math.round(s[k]/peso);}return o;}

function espelhar(a,h,v){const n=a.width,o={width:n,height:n,data:new Uint8Array(a.data.length)};for(let y=0;y<n;y++)for(let x=0;x<n;x++){const sx=h?n-1-x:x,sy=v?n-1-y:y;o.data.set(a.data.subarray((sy*n+sx)*4,(sy*n+sx)*4+4),(y*n+x)*4);}return o;}
const imagens={};for(const n of[cfg.tamanho,cfg.master]){const a=reduzir(fonte,n),pasta=n===cfg.master?'masters':'derivados';fs.mkdirSync(new URL(pasta+'/',import.meta.url),{recursive:true});cfg.estados.forEach((s,i)=>{const o=espelhar(a,...cfg.espelhos[i]);write(pasta+'/'+s+'.png',encodePng(o));if(n===cfg.tamanho)imagens[s]=o;});}
function estat(a){let sum=0,sq=0;const rgb=[0,0,0],n=a.width*a.height;for(let p=0;p<a.data.length;p+=4){const l=cfg.luminancia.reduce((v,k,i)=>v+k*a.data[p+i],0);sum+=l;sq+=l*l;for(let k=0;k<3;k++)rgb[k]+=a.data[p+k];}return{rgb:rgb.map(v=>v/n),media:sum/n,desvio:Math.sqrt(sq/n-(sum/n)**2)};}

const costuras=[];for(const sa of cfg.estados)for(const sb of cfg.estados)for(const eixo of['x','y']){const a=imagens[sa],b=imagens[sb],n=a.width;let total=0;for(let t=0;t<n;t++)for(let k=0;k<3;k++){const pa=eixo==='x'?(t*n+n-1)*4+k:((n-1)*n+t)*4+k,pb=eixo==='x'?(t*n)*4+k:t*4+k;total+=Math.abs(a.data[pa]-b.data[pb]);}costuras.push({a:sa,b:sb,eixo,mediaRGB:total/(n*3)});}
const hash=p=>createHash('sha256').update(read(p)).digest('hex');
const arquivos=cfg.estados.map(s=>({estado:s,sha256:hash('derivados/'+s+'.png'),sha256Master:hash('masters/'+s+'.png'),...estat(imagens[s])}));
const grama=decodePng(fs.readFileSync(new URL('../../../../sprites/terrain/pintados/solo-seco/grama-padrao.png',import.meta.url)));
const relatorio={fonte:{sha256:hash(cfg.fonte),largura:fonte.width,altura:fonte.height},arquivos,costuras,costuraMax:Math.max(...costuras.map(c=>c.mediaRGB)),diferencaLuminosidade:estat(grama).media-estat(imagens.padrao).media};
write('relatorio.json',JSON.stringify(relatorio,null,2)+'\n');
const apto=relatorio.costuraMax<=cfg.costuraMax&&relatorio.diferencaLuminosidade>=cfg.diferencaMinDeLuminosidade&&arquivos.every(a=>a.desvio>=cfg.desvioMin&&a.desvio<=cfg.desvioMax)&&new Set(arquivos.map(a=>a.sha256)).size===4;
write('validacao.json',JSON.stringify({aptoTecnico:apto,costuraMax:relatorio.costuraMax,diferencaLuminosidade:relatorio.diferencaLuminosidade,arquivos:4},null,2));
console.log(JSON.stringify({aptoTecnico:apto,costuraMax:relatorio.costuraMax,diferencaLuminosidade:relatorio.diferencaLuminosidade,arquivos:arquivos.map(a=>({estado:a.estado,media:a.media,desvio:a.desvio}))}));
if(!apto)process.exitCode=1;
