import type Phaser from 'phaser';
import type {ConfigDoClimaVisual,Gota} from './clima-visual';
export interface AcabamentoDaChuva {
 readonly material:{readonly larguraPx:number;readonly alturaPx:number;readonly superamostragem:number;readonly nucleoPx:number;readonly larguraCaudaRelativa:number};
 readonly perfilAlfa:readonly (readonly number[])[];readonly variacao:number;
 readonly camadas:readonly {readonly comprimento:number;readonly larguraPx:number;readonly alfa:number}[];
}
export interface EstiloDaGota {readonly camada:number;readonly comprimento:number;readonly larguraPx:number;readonly alfa:number}
const hash=(seed:number,i:number)=>{let h=Math.imul(seed^i,0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);return((h^(h>>>16))>>>0)/0x100000000;};
export function estilosDaChuva(config:ConfigDoClimaVisual):readonly EstiloDaGota[]{
 const a=config.chuva.acabamento;
 return Array.from({length:config.chuva.maximo},(_,i)=>{
  const camada=Math.floor(hash(config.semente,i+1)*a.camadas.length),c=a.camadas[camada]!;
  const variacao=1+a.variacao*(2*hash(config.semente,i+config.chuva.maximo+1)-1);
  return {camada,comprimento:c.comprimento*variacao,larguraPx:c.larguraPx*variacao,alfa:config.chuva.alfa*c.alfa};
 });
}
/** Material VFX: alfa suave e ponta afilada, sem PNG nem alteracao da arte do mapa. */
export function materialDaChuva(a:AcabamentoDaChuva){
 const m=a.material,w=m.larguraPx*m.superamostragem,h=m.alturaPx*m.superamostragem,pixels=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++){
  const t=y/(h-1);let envelope=0;
  for(let i=1;i<a.perfilAlfa.length;i++){const de=a.perfilAlfa[i-1]!,ate=a.perfilAlfa[i]!;if(t>=de[0]!&&t<=ate[0]!){const f=(t-de[0]!)/(ate[0]!-de[0]!);envelope=de[1]!+(ate[1]!-de[1]!)*f;break;}}
  const sigma=m.nucleoPx/2*(m.larguraCaudaRelativa+(1-m.larguraCaudaRelativa)*t);
  for(let x=0;x<w;x++){const d=(x-(w-1)/2)/m.superamostragem,k=(y*w+x)*4;pixels[k]=255;pixels[k+1]=255;pixels[k+2]=255;pixels[k+3]=Math.round(255*envelope*Math.exp(-d*d/(2*sigma*sigma)));}
 }
 return {largura:w,altura:h,pixels};
}
export interface DebugDaChuva {readonly pool:number;readonly ativas:number;readonly texturas:number;readonly resolucao:readonly number[];readonly niveisDeAlfa:number;readonly atualizacoes:number;readonly amostras:readonly {readonly camada:number;readonly larguraTela:number;readonly comprimentoTela:number;readonly alfa:number;readonly xTela:number;readonly yTela:number;readonly derivaPx:number}[]}
/** Pool da tela: movimento continua usando exatamente as gotas/tempo do clima existente. */
export class ChuvaSuave {
 private readonly imagens:Phaser.GameObjects.Image[];
 private readonly estilos:readonly EstiloDaGota[];
 private readonly resolucao:readonly number[];
 private readonly niveisDeAlfa:number;
 private atualizacoes=0;
 private readonly chave='clima:chuva:material-suave';
 constructor(private readonly cena:Phaser.Scene,private readonly config:ConfigDoClimaVisual,profundidade:number){
  this.estilos=estilosDaChuva(config);const m=materialDaChuva(config.chuva.acabamento);
  if(cena.textures.exists(this.chave))cena.textures.remove(this.chave);
  const textura=cena.textures.createCanvas(this.chave,m.largura,m.altura);if(!textura)throw Error('Chuva: material indisponivel');
  const ctx=textura.getContext(),image=ctx.createImageData(m.largura,m.altura);image.data.set(m.pixels);ctx.putImageData(image,0,0);textura.refresh();
  const real=ctx.getImageData(0,0,m.largura,m.altura).data,alfas=new Set<number>();for(let i=3;i<real.length;i+=4)alfas.add(real[i]!);
  this.resolucao=[m.largura,m.altura];this.niveisDeAlfa=alfas.size;
  this.imagens=this.estilos.map(e=>cena.add.image(0,0,this.chave).setOrigin(.5,0).setScrollFactor(0).setDepth(profundidade).setTint(Number.parseInt(config.chuva.cor.slice(1),16)).setAlpha(e.alfa).setVisible(false));
 }
 atualizar(gotas:readonly Gota[],ajuste:{readonly x:number;readonly y:number;readonly escala:number}):DebugDaChuva{
  this.atualizacoes++;
  for(let i=0;i<this.imagens.length;i++){
   const img=this.imagens[i]!,g=gotas[i];img.setVisible(g!==undefined);if(!g)continue;
   const e=this.estilos[i]!,m=this.config.chuva.acabamento.material;
   img.setPosition(ajuste.x+g.x*ajuste.escala,ajuste.y+g.y*ajuste.escala)
    .setDisplaySize(e.larguraPx*m.larguraPx/m.nucleoPx*ajuste.escala,Math.hypot(g.dx,g.dy)*e.comprimento*ajuste.escala)
    .setRotation(Math.atan2(-g.dx,g.dy));
  }
  return {pool:this.imagens.length,ativas:this.imagens.filter(i=>i.visible).length,texturas:this.cena.textures.exists(this.chave)?1:0,resolucao:this.resolucao,niveisDeAlfa:this.niveisDeAlfa,atualizacoes:this.atualizacoes,
   amostras:this.imagens.flatMap((img,i)=>img.visible&&i<this.config.chuva.acabamento.camadas.length*2?[{camada:this.estilos[i]!.camada,larguraTela:img.displayWidth/ajuste.escala*this.config.chuva.acabamento.material.nucleoPx/this.config.chuva.acabamento.material.larguraPx,comprimentoTela:img.displayHeight/ajuste.escala,alfa:img.alpha,xTela:(img.x-ajuste.x)/ajuste.escala,yTela:(img.y-ajuste.y)/ajuste.escala,derivaPx:gotas[i]!.derivaPx}]:[])};
 }
}
