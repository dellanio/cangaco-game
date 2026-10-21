import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { decodePng, encodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
// Pillow existe no ambiente de arte; a conversão prova igualdade RGBA antes de retornar.
function baseCompacta(im) {
  const result=spawnSync('python',['tools/comprimir-base-depuracao.py'],{
    input:encodePng(im),maxBuffer:64*1024*1024,
  });
  if(result.status!==0)throw Error('Compressão lossless falhou: '+result.stderr?.toString());
  return result.stdout;
}
const root='D:/projetos-pessoal/cangaco-game-candidatos/exportacoes/2026-10-20-29-unidades-frente-3d';
export function limitesPixels(im,rect={x:0,y:0,w:im.width,h:im.height}) {
  let x0=rect.w,y0=rect.h,x1=-1,y1=-1;
  for(let y=0;y<rect.h;y++)for(let x=0;x<rect.w;x++)if(im.data[((rect.y+y)*im.width+rect.x+x)*4+3]>=128){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  return {x:x0,y:y0,w:Math.max(0,x1-x0+1),h:Math.max(0,y1-y0+1)};
}
function crop(im,box){
  const x=Math.max(0,box.x-16),y=Math.max(0,box.y-16),w=Math.min(im.width,box.x+box.w+16)-x,h=Math.min(im.height,box.y+box.h+16)-y,data=new Uint8Array(w*h*4);
  for(let yy=0;yy<h;yy++)data.set(im.data.subarray(((y+yy)*im.width+x)*4,((y+yy)*im.width+x+w)*4),yy*w*4);
  return {width:w,height:h,data};
}
function cinco(im){
  const N=im.width*im.height,seen=new Uint8Array(N),parts=[];
  for(let st=0;st<N;st++){
    if(seen[st]||im.data[st*4+3]<128)continue;
    const q=[st];seen[st]=1;let x0=im.width,y0=im.height,x1=-1,y1=-1;
    for(let i=0;i<q.length;i++){const n=q[i],x=n%im.width,y=Math.floor(n/im.width);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy,j=yy*im.width+xx;if(xx>=0&&yy>=0&&xx<im.width&&yy<im.height&&!seen[j]&&im.data[j*4+3]>=128){seen[j]=1;q.push(j);}}
    }if(q.length>=5000)parts.push({q,x0,y0,x1,y1});
  }
  if(parts.length!==5)throw Error('Master sem cinco figuras separadas:'+parts.length);
  return parts.sort((a,b)=>a.x0-b.x0).map(c=>{
    const mask=new Uint8Array(N);for(const n of c.q){mask[n]=1;const x=n%im.width,y=Math.floor(n/im.width);for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const xx=x+dx,yy=y+dy,j=yy*im.width+xx;if(xx>=0&&yy>=0&&xx<im.width&&yy<im.height&&im.data[j*4+3]<128)mask[j]=1;}}
    const x0=Math.max(0,c.x0-16),y0=Math.max(0,c.y0-16),w=Math.min(im.width,c.x1+17)-x0,h=Math.min(im.height,c.y1+17)-y0,data=new Uint8Array(w*h*4);let retained=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const j=(y+y0)*im.width+x+x0;if(mask[j]){data.set(im.data.subarray(j*4,j*4+4),(y*w+x)*4);if(im.data[j*4+3]>=128)retained++;}}
    if(retained!==c.q.length)throw Error('Perda de silhueta nativa');
    return {width:w,height:h,data};
  });
}
export function baseNativa(id,legado,embed){
  // O Serf histórico do pacote3D foi rejeitado; a página usa seu atlas atual.
  if(id==='serf')return {image:null,frames:{}};
  const index=JSON.parse(fs.readFileSync(root+'/indice.json','utf8')),front=index.find(x=>x.id===id);
  if(!front)throw Error('Frente ausente:'+id);
  const f=decodePng(fs.readFileSync(root+'/'+front.arquivo)),frontImage=crop(f,limitesPixels(f)),views={s:frontImage};
  if(!['serf','laborer'].includes(id)){
    const origin=JSON.parse(fs.readFileSync('assets/base/units/pintados-bases/'+id+'/origem.json','utf8'));
    const parts=cinco(decodePng(fs.readFileSync(origin.origemExterna.replaceAll('\\','/'))));
    for(const [i,d]of ['s','se','l','ne','n'].entries())if(d!=='s')views[d]=parts[i];
  }else if(id==='laborer'){
    const src='D:/projetos-pessoal/cangaco-game-teste-spritecook/assets/base/units/laborer-spritecook-pintado/';
    for(const d of ['n','l','ne','se']){const im=decodePng(fs.readFileSync(src+'prep_'+(d==='l'?'e':d)+'.png'));views[d]=crop(im,limitesPixels(im));}
  }
  const width=Object.values(views).reduce((n,im)=>n+im.width,0),height=Math.max(...Object.values(views).map(im=>im.height)),data=new Uint8Array(width*height*4),frames={};let x=0;
  for(const [dir,im]of Object.entries(views)){
    for(let y=0;y<im.height;y++)data.set(im.data.subarray(y*im.width*4,(y+1)*im.width*4),(y*width+x)*4);
    const box=limitesPixels(im),old=legado[id+'/parado/'+dir+'/0000']??legado[id+'/parado/s/0000'],oldHeight=old.pixelBox.h;
    const target=id==='laborer'?(dir==='l'?92:dir==='se'||dir==='ne'?89:86):oldHeight*(dir==='l'?92:dir==='se'||dir==='ne'?89:86)/73;
    frames[id+'/parado/'+dir+'/0000']={frame:{x,y:0,w:im.width,h:im.height},sourceSize:{w:im.width,h:im.height},spriteSourceSize:{x:0,y:0,w:im.width,h:im.height},pixelBox:box,displayScale:target/box.h,anchor:[.5,(box.y+box.h)/im.height],sourceNote:dir==='s'?front.observacao:'Master original próprio · vista '+dir};
    x+=im.width;
  }
  return {image:embed(baseCompacta({width,height,data}),'image/webp'),frames};
}

