import type {CampoDaAreia} from './terreno-natural';
/** O campo mistura materiais sobre uma base unica: nao recorta a mistura nos limites logicos dos tiles. */
export function mascarasDoSoloPintado(campo: CampoDaAreia, tipoDoTile: (gx:number,gy:number)=>'areia'|'grama'|'outro', amostrasPorTile:number): {
  readonly grama: Uint8Array; readonly areia: Uint8Array;
} {
  const grama = new Uint8Array(campo.largura * campo.altura), areia = new Uint8Array(grama.length);
  for (let y=0;y<campo.altura;y++) for (let x=0;x<campo.largura;x++) {
    const tipo = tipoDoTile(Math.floor(x/amostrasPorTile),Math.floor(y/amostrasPorTile));
    if (tipo !== 'grama' && tipo !== 'areia') continue;
    const i=y*campo.largura+x;
    grama[i]=255;
    areia[i]=Math.round(campo.areia[i]!*255);
  }
  return {grama,areia};
}
