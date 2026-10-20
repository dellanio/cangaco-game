/** Acompanha as solas da pose inicial; ferramenta perto dos pes nao e apoio. */
export function medirApoio(quadros, { pe, faixaSolaPx, buscaApoioPx, alfa }) {
 const base=quadros[0],w=base.width,top=pe-faixaSolaPx+1,seen=new Set(),solas=[];
 for(let y=top;y<=pe;y++)for(let x=0;x<w;x++){
  const k=y*w+x;if(seen.has(k)||base.data[k*4+3]<alfa)continue;
  const stack=[[x,y]],pixels=[];seen.add(k);
  while(stack.length){const[x,y]=stack.pop();pixels.push([x,y]);for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,kk=yy*w+xx;if(xx<0||xx>=w||yy<top||yy>pe||seen.has(kk)||base.data[kk*4+3]<alfa)continue;seen.add(kk);stack.push([xx,yy]);}}
  solas.push(pixels);
 }
 const modelos=solas.sort((a,b)=>b.length-a.length).slice(0,2);
 return modelos.map(pixels=>quadros.map(img=>{
  let best=Infinity,shift=0;
  for(let dx=-buscaApoioPx;dx<=buscaApoioPx;dx++){
   let score=0;
   for(const[x,y]of pixels){const xx=x+dx,i=(y*w+x)*4,j=(y*w+xx)*4;if(xx<0||xx>=w){score+=4*255*255;continue}for(let c=0;c<4;c++)score+=(img.data[j+c]-base.data[i+c])**2;}
   // Desempate prefere o menor deslocamento: a ferramenta pode cobrir parte de uma bota.
   if(score<best||score===best&&Math.abs(dx)<Math.abs(shift)){best=score;shift=dx;}
  }
  return {deslocamento:shift,erroMedio:best/pixels.length};
 }));
}
