import { URL } from 'node:url';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {decodePng,encodePng} from '../../../../../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
const cfg=JSON.parse(fs.readFileSync(new URL('configuracao.json',import.meta.url),'utf8'));
const read=p=>fs.readFileSync(new URL(p,import.meta.url)),write=(p,b)=>fs.writeFileSync(new URL(p,import.meta.url),b);
function recorte(a,c){if(!c)return a;const[x,y,w,h]=c,o={width:w,height:h,data:new Uint8Array(w*h*4)};for(let j=0;j<h;j++)o.data.set(a.data.subarray(((y+j)*a.width+x)*4,((y+j)*a.width+x+w)*4),j*w*4);return o;}
const agua=recorte(decodePng(read(cfg.fonteAgua??'agua-original-1.png')),cfg.cropAgua),solo=decodePng(read('margem-original-1.png'));
function reduzir(a,n){const o={width:n,height:n,data:new Uint8Array(n*n*4)};for(let y=0;y<n;y++)for(let x=0;x<n;x++){const sx0=x*a.width/n,sx1=(x+1)*a.width/n,sy0=y*a.height/n,sy1=(y+1)*a.height/n,s=[0,0,0,0];let peso=0;for(let sy=Math.floor(sy0);sy<Math.ceil(sy1);sy++)for(let sx=Math.floor(sx0);sx<Math.ceil(sx1);sx++){const w=(Math.min(sx+1,sx1)-Math.max(sx,sx0))*(Math.min(sy+1,sy1)-Math.max(sy,sy0));for(let k=0;k<4;k++)s[k]+=a.data[(sy*a.width+sx)*4+k]*w;peso+=w;}for(let k=0;k<4;k++)o.data[(y*n+x)*4+k]=Math.round(s[k]/peso);}return o;}
const imagens={};
for(const n of [cfg.tamanho,cfg.master]){const a=reduzir(agua,n),s=reduzir(solo,n),f=n/cfg.tamanho;const pasta=n===cfg.master?'masters':'derivados';fs.mkdirSync(new URL(pasta+'/',import.meta.url),{recursive:true});
 cfg.estados.forEach((estado,i)=>{const [dx,dy]=cfg.deslocamentos[i],out={width:n,height:n,data:new Uint8Array(n*n*4)};for(let y=0;y<n;y++)for(let x=0;x<n;x++){const src=(((y+dy*f)%n)*n+(x+dx*f)%n)*4;out.data.set(a.data.subarray(src,src+4),(y*n+x)*4);}write(pasta+'/'+estado+'.png',encodePng(out));if(n===cfg.tamanho)imagens[estado]=out;});
 for(let mask=0;mask<16;mask++){const out={width:n,height:n,data:new Uint8Array(n*n*4)};for(let y=0;y<n;y++)for(let x=0;x<n;x++){let alpha=0;for(const [bit,d,t]of [[1,y,x],[2,n-1-x,y],[4,n-1-y,x],[8,x,y]])if(mask&bit){const wave=cfg.margem.amplitudes.reduce((v,a,i)=>v+a*Math.sin(2*Math.PI*cfg.margem.frequencias[i]*t/(n-1)),0);const q=Math.max(0,Math.min(1,(cfg.margem.largura*f+wave*f-d)/(cfg.margem.feather*f)));alpha=Math.max(alpha,q*q*(3-2*q));}const p=(y*n+x)*4;out.data.set(s.data.subarray(p,p+3),p);out.data[p+3]=Math.round(alpha*255);}const id='borda-m'+mask;write(pasta+'/'+id+'.png',encodePng(out));if(n===cfg.tamanho)imagens[id]=out;}
}
function estat(a){let sum=0,sq=0;for(let p=0;p<a.data.length;p+=4){const l=cfg.luminancia.reduce((v,k,i)=>v+k*a.data[p+i],0);sum+=l;sq+=l*l;}const n=a.width*a.height;return{media:sum/n,desvio:Math.sqrt(sq/n-(sum/n)**2)};}
const costuras=[];for(const sa of cfg.estados)for(const sb of cfg.estados)for(const eixo of ['x','y']){const a=imagens[sa],b=imagens[sb],n=a.width;let total=0;for(let t=0;t<n;t++)for(let k=0;k<3;k++){const pa=eixo==='x'?(t*n+n-1)*4+k:((n-1)*n+t)*4+k,pb=eixo==='x'?(t*n)*4+k:t*4+k;total+=Math.abs(a.data[pa]-b.data[pb]);}costuras.push({a:sa,b:sb,eixo,mediaRGB:total/(n*3)});}
const arquivos=Object.keys(imagens).map(id=>({estado:id,sha256:createHash('sha256').update(read('derivados/'+id+'.png')).digest('hex'),...estat(imagens[id])}));
write('relatorio.json',JSON.stringify({arquivos,costuras,costuraMaxMedida:Math.max(...costuras.map(v=>v.mediaRGB))},null,2)+'\n');
// Prancha de verificacao: repeticao uniforme/mista e todas as mascaras compostas.
const w=cfg.tamanho*10,h=cfg.tamanho*10,board={width:w,height:h,data:new Uint8Array(w*h*4)};
function blit(img,ox,oy,tint=1){for(let y=0;y<img.height;y++)for(let x=0;x<img.width;x++){const p=(y*img.width+x)*4,q=((oy+y)*w+ox+x)*4,a=img.data[p+3]/255;for(let k=0;k<3;k++)board.data[q+k]=Math.round(img.data[p+k]*tint*a+board.data[q+k]*(1-a));board.data[q+3]=255;}}
for(let lado=0;lado<2;lado++){const ox=lado*cfg.tamanho*5,tint=lado? .8:1;for(let y=0;y<3;y++)for(let x=0;x<3;x++)blit(imagens.padrao,ox+x*cfg.tamanho,y*cfg.tamanho,tint);for(let y=0;y<3;y++)for(let x=0;x<3;x++)blit(imagens[cfg.estados[(x+y)%4]],ox+x*cfg.tamanho,(y+3)*cfg.tamanho,tint);for(let mask=0;mask<16;mask++){const x=ox+(mask%4)*cfg.tamanho,y=(6+Math.floor(mask/4))*cfg.tamanho;const xx=x;blit(imagens.padrao,xx,y,tint);blit(imagens['borda-m'+mask],xx,y,tint);}}
write('prancha-base.png',encodePng(board));
