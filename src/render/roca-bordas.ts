import cfg from '../../data/roca-bordas.json';
import { chaoDaRoca } from './chao-da-roca';
import { extrudarTira } from './extrusao-de-tira';
export const configDasBordasDaRoca = cfg;
type Recursos = Parameters<typeof chaoDaRoca>[0];
const SEM_CAMPOS:ReadonlySet<string>=new Set();
/** Bits dos vizinhos cultivados: N1,L2,S4,O8. Cana e milho compartilham borda. */
export function vizinhosDoRocado(recursos: Readonly<Record<string,Recursos>>,gx:number,gy:number,estaticos:ReadonlySet<string>=SEM_CAMPOS):number {
  return [[0,-1],[1,0],[0,1],[-1,0]].reduce((mask,p,i)=>mask|(chaoDaRoca(recursos[`${gx+p[0]!},${gy+p[1]!}`])!==null||estaticos.has(`${gx+p[0]!},${gy+p[1]!}`)?1<<i:0),0);
}
export function indiceComBordaDoRocado(base:number,vizinhos:number):number { return vizinhos===15?base:base+8*(vizinhos+1); }
/** Extremos e tangentes coincidem entre celulas, independentemente da variante. */
export function recuoDaBordaDaRoca(t:number,perfil:number,semente:number):number {
  const fase=((Math.imul(semente|0,31)+Math.imul(perfil+1,137))>>>0)%997/997*Math.PI*2;
  const ruido=cfg.periodos.reduce((s,p,i)=>s+cfg.pesos[i]!*Math.sin(t*Math.PI*2*p+fase*(i+1)),0);
  return cfg.recuoPx+cfg.amplitudePx*Math.sin(Math.PI*t)**2*ruido;
}
/** Alfa de cobertura; nao altera cor nem cria desenho de terreno. */
export function alfaDoRocado(tilePx:number,vizinhos:number,variante:number,semente:number):Uint8ClampedArray {
  const alfa=new Uint8ClampedArray(tilePx*tilePx);
  for(let y=0;y<tilePx;y++)for(let x=0;x<tilePx;x++){
    let a=1;
    const lados=[[y,x], [tilePx-1-x,y], [tilePx-1-y,x], [x,y]];
    for(let lado=0;lado<4;lado++)if(!(vizinhos&(1<<lado))){
      const [dist,t]=lados[lado]!;
      const recuo=recuoDaBordaDaRoca(t!/(tilePx-1),variante*4+lado,semente);
      const f=Math.max(0,Math.min(1,(dist!-recuo)/cfg.transicaoPx));
      a*=f*f*(3-2*f);
    }
    alfa[y*tilePx+x]=Math.round(a*255);
  }
  return alfa;
}
/** Atlas compacto, extrudado em ambos eixos. RGB das fontes fica byte a byte igual. */
export function atlasDosRocados(fontes:readonly (Uint8ClampedArray|null)[],tilePx:number,semente:number,irregular:boolean){
  const quantidade=irregular?129:9,colunas=irregular?cfg.colunasAtlas:quantidade,linhas=Math.ceil(quantidade/colunas);
  const tiles=Array.from({length:colunas*linhas},()=>new Uint8ClampedArray(tilePx*tilePx*4));
  for(let base=1;base<=8;base++){
    const fonte=fontes[base-1];if(!fonte)continue;
    tiles[base]!.set(fonte);
    if(irregular)for(let mask=0;mask<15;mask++){
      const a=alfaDoRocado(tilePx,mask,(base-1)%4,semente),out=tiles[indiceComBordaDoRocado(base,mask)]!;
      out.set(fonte);for(let i=0;i<a.length;i++)out[i*4+3]=Math.round(fonte[i*4+3]!*a[i]!/255);
    }
  }
  const linhasExtrudadas=[];
  for(let row=0;row<linhas;row++){
    const pixels=new Uint8ClampedArray(colunas*tilePx*tilePx*4);
    for(let col=0;col<colunas;col++)for(let y=0;y<tilePx;y++)pixels.set(tiles[row*colunas+col]!.subarray(y*tilePx*4,(y+1)*tilePx*4),(y*colunas*tilePx+col*tilePx)*4);
    linhasExtrudadas.push(extrudarTira(pixels,tilePx,colunas));
  }
  const primeira=linhasExtrudadas[0]!,pixels=new Uint8ClampedArray(primeira.largura*primeira.altura*linhas*4);
  linhasExtrudadas.forEach((linha,i)=>pixels.set(linha.pixels,i*linha.pixels.length));
  return {pixels,largura:primeira.largura,altura:primeira.altura*linhas,margem:primeira.margem,espacamento:primeira.espacamento,colunas,quantidade};
}
