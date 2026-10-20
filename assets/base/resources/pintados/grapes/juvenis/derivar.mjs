import {URL} from 'node:url';import process from 'node:process';import console from 'node:console';
import fs from 'node:fs';import {createHash} from 'node:crypto';
import {decodePng,encodePng} from '../../../../../../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
const cfg=JSON.parse(fs.readFileSync(new URL('configuracao.json',import.meta.url),'utf8'));
const state=process.argv[2]??'presente',spec=cfg.estados[state],source=process.argv[3]??spec.fonte;
const read=p=>fs.readFileSync(new URL(p,import.meta.url)),write=(p,b)=>fs.writeFileSync(new URL(p,import.meta.url),b);
const bytes=read(source),img=decodePng(bytes);const hash=b=>createHash('sha256').update(b).digest('hex');
function box(a){let x0=a.width,y0=a.height,x1=-1,y1=-1,n=0;for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++)if(a.data[(y*a.width+x)*4+3]>=128){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);n++;}if(!n)throw Error('PNG vazio');return{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1,n};}
const b=box(img);if(b.x<2||b.y<2||b.x+b.w>img.width-2||b.y+b.h>img.height-2)throw Error('Fonte sem margem');
function sample(x,y){if(x<0||y<0||x>img.width-1||y>img.height-1)return[0,0,0,0];const ix=Math.floor(x),iy=Math.floor(y),dx=x-ix,dy=y-iy,s=[0,0,0,0];for(const [xx,wx]of[[ix,1-dx],[Math.min(ix+1,img.width-1),dx]])for(const [yy,wy]of[[iy,1-dy],[Math.min(iy+1,img.height-1),dy]]){const p=(yy*img.width+xx)*4,a=img.data[p+3]/255,w=wx*wy;for(let k=0;k<3;k++)s[k]+=img.data[p+k]*a*w;s[3]+=a*w;}return s[3]?[...s.slice(0,3).map(v=>Math.round(v/s[3])),Math.round(s[3]*255)]:[0,0,0,0];}
let rootX=0,n=0;for(let y=Math.floor(b.y+b.h*(1-cfg.regiaoDaRaizInferior));y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)if(img.data[(y*img.width+x)*4+3]>=128){rootX+=x;n++;}rootX/=n;
function render(scale,width=cfg.tamanho[0],height=cfg.tamanho[1]){const a={width,height,data:new Uint8Array(width*height*4)},factor=width/cfg.tamanho[0];for(let y=0;y<height;y++)for(let x=0;x<width;x++){const px=sample((x/factor-cfg.tamanho[0]*cfg.anchor[0])/scale+rootX,(y/factor-cfg.pe)/scale+b.y+b.h-1);a.data.set(px,(y*width+x)*4);}return a;}
function bordaTransparente(a){for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++)if((x===0||y===0||x===a.width-1||y===a.height-1)&&a.data[(y*a.width+x)*4+3]!==0)return false;return true;}
let out,bb,scale;
for(let nominal=spec.altura-1;nominal<=spec.altura+3;nominal+=.125){const s=nominal/b.h,a=render(s),q=box(a);if(q.h===spec.altura&&q.w<=spec.larguraMax&&bordaTransparente(registrar(a,cfg.pe))){out=a;scale=s;break;}}
if(!out)throw Error('Nao atinge altura e largura contratadas por escala uniforme');
function registrar(a,pe){const q=box(a),dy=pe-(q.y+q.h-1),v={width:a.width,height:a.height,data:new Uint8Array(a.data.length)};for(let y=0;y<a.height;y++){const yy=y+dy;if(yy>=0&&yy<a.height)v.data.set(a.data.subarray(y*a.width*4,(y+1)*a.width*4),yy*a.width*4);}return v;}
out=registrar(out,cfg.pe);bb=box(out);if(bb.h!==spec.altura||bb.w>spec.larguraMax||bb.y+bb.h-1!==cfg.pe)throw Error('Registro alterou contrato');
const png=encodePng(out);write(state+'.png',png);let master,masterScale;
for(let nominal=spec.altura*2-1;nominal<=spec.altura*2+3;nominal+=.125){const ms=nominal/(b.h*2),a=render(ms,cfg.tamanho[0]*2,cfg.tamanho[1]*2),q=box(a);if(q.h===spec.altura*2&&q.w<=spec.larguraMax*2&&bordaTransparente(registrar(a,cfg.pe*2))){master=registrar(a,cfg.pe*2);masterScale=ms;break;}}
if(!master)throw Error('Master nao atinge altura e largura contratadas');
write(state+'-master-2x.png',encodePng(master));
const report={estado:state,fonte:source,sha256:hash(bytes),canvasFonte:[img.width,img.height],caixaFonte:b,raizX:rootX,escala:scale,tamanho:cfg.tamanho,anchor:cfg.anchor,pe:cfg.pe,caixa:bb,master:{tamanho:[master.width,master.height],caixa:box(master),escala:masterScale,sha256:hash(encodePng(master))},sha256Derivado:hash(png),origem:'recorte,escala uniforme bilinear com alfa premultiplicado,registro rigido;nenhuma pintura por codigo'};write(state+'-relatorio.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
