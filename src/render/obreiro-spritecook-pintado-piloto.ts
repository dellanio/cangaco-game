import atlasJson from '../../assets/sprites/units/obreiro-spritecook-pintado/laborer.json';
import atlasUrl from '../../assets/sprites/units/obreiro-spritecook-pintado/laborer.png?url';
import manifesto from '../../assets/sprites/units/obreiro-spritecook-pintado/manifesto.json';
import type { Manifesto, EntradaDeCamada } from './manifesto';
import { chaveDoAtlas } from './animacao-de-unidade';
export const obreiroSpriteCookPintado = manifesto.assets[0]! as unknown as EntradaDeCamada;
export const atlasDoObreiroSpriteCook = { chave: chaveDoAtlas('laborer'), url: atlasUrl, dados: atlasJson };
export function comObreiroSpriteCook(original: Manifesto): Manifesto {
  return { ...original, assets: original.assets.map(e => e.tipo === 'unidade' && e.id === 'laborer' ? obreiroSpriteCookPintado : e) };
}
