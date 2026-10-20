/** Ruido gradiente Perlin 2D puro. Gradientes unitarios, hash sem estado e fade quintico C2. */
export interface ConfigDoPerlin {
  readonly semente: number;
  readonly escalaEspacial: number;
  readonly periodoTicks: number;
  readonly intensidade: number;
}
const diagonal = Math.SQRT1_2;
const gradientes = [[1,0],[-1,0],[0,1],[0,-1],[diagonal,diagonal],[-diagonal,diagonal],[diagonal,-diagonal],[-diagonal,-diagonal]] as const;
const fade = (t:number):number => t*t*t*(t*(t*6-15)+10);
const misturar = (a:number,b:number,t:number):number => a+(b-a)*t;
function produto(x:number,y:number,dx:number,dy:number,semente:number):number {
  let h=Math.imul(x,0x1f123bb5)^Math.imul(y,0x5f356495)^semente;
  h=Math.imul(h^(h>>>16),0x45d9f3b);h^=h>>>16;
  const g=gradientes[h&7]!;
  return g[0]*dx+g[1]*dy;
}
/** Limitado em [-1,1] pela norma dos gradientes; nao e value noise. */
export function perlin2D(x:number,y:number,semente:number):number {
  const ix=Math.floor(x),iy=Math.floor(y),dx=x-ix,dy=y-iy;
  const a=misturar(produto(ix,iy,dx,dy,semente),produto(ix+1,iy,dx-1,dy,semente),fade(dx));
  const b=misturar(produto(ix,iy+1,dx,dy-1,semente),produto(ix+1,iy+1,dx-1,dy-1,semente),fade(dx));
  return misturar(a,b,fade(dy))*Math.SQRT1_2 + 0;
}
