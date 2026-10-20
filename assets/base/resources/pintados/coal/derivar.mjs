import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {URL} from 'node:url';
import console from 'node:console';
import {decodePng,encodePng} from '../../../../../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
const root=new URL('./',import.meta.url),hash=b=>createHash('sha256').update(b).digest('hex');
const report=[];
for(const estado of ['presente','reduzido','remanescente']){
 const bytes=fs.readFileSync(new URL(estado+'-original-1.png',root)),img=decodePng(bytes);
 if(img.width!==img.height)throw Error(estado+': fonte nao quadrada');
 for(let n=3;n<img.data.length;n+=4)if(img.data[n]!==255)throw Error(estado+': fonte nao opaca');
 const derivar=size=>{const out={width:size,height:size,data:new Uint8Array(size*size*4)};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const sx=Math.max(0,Math.min(img.width-1,(x+.5)*img.width/size-.5)),sy=Math.max(0,Math.min(img.height-1,(y+.5)*img.height/size-.5)),ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
 for(let k=0;k<4;k++){let v=0;for(const[xx,wx]of [[ix,1-fx],[Math.min(ix+1,img.width-1),fx]])for(const[yy,wy]of [[iy,1-fy],[Math.min(iy+1,img.height-1),fy]])v+=img.data[(yy*img.width+xx)*4+k]*wx*wy;out.data[(y*size+x)*4+k]=Math.round(v);}}
 return out;};
 const runtime=derivar(512),master=derivar(1024),png=encodePng(runtime),mpng=encodePng(master);fs.writeFileSync(new URL(estado+'.png',root),png);fs.writeFileSync(new URL(estado+'-master-2x.png',root),mpng);
 let horizontal=0,vertical=0;for(let i=0;i<512;i++)for(let k=0;k<3;k++){horizontal+=Math.abs(runtime.data[(i*512)*4+k]-runtime.data[(i*512+511)*4+k]);vertical+=Math.abs(runtime.data[i*4+k]-runtime.data[(511*512+i)*4+k]);}
 report.push({estado,fonte:estado+'-original-1.png',sha256Fonte:hash(bytes),tamanhoFonte:[img.width,img.height],tamanho:[512,512],master:[1024,1024],sha256:hash(png),sha256Master:hash(mpng),costuraRGBMedia:{horizontal:horizontal/1536,vertical:vertical/1536},origem:'escala uniforme bilinear do quadro inteiro opaco; sem pintura, mascara ou retoque de borda'});
}
fs.writeFileSync(new URL('derivacao.json',root),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));