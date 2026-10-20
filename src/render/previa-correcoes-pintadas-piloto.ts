import config from '../../data/previa-correcoes-pintadas.json';
import type { EntradaDeAsset } from './manifesto';
const arquivos = import.meta.glob('../../assets/sprites/previas/correcoes/**/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string,string>;
export const urlsDaPrevia: Readonly<Record<string,string>> = Object.fromEntries(config.images.filter(a => a.id !== config.quarry.image && !config.ground.some(g => g.id === a.id)).map(a => [a.key, arquivos['../../assets/'+a.file]! ]));
interface Extras { readonly predios?: readonly EntradaDeAsset[]; readonly texturas?: Readonly<Record<string,string>>; readonly iconesDePredio?: Readonly<Record<string,string>> }
export function comPrevia<T extends Extras>(base: T) {
  const fontes = config.ground.map(g => base.texturas?.[`terreno:campoArado:${g.state}`]);
  const terrenos = fontes.every(Boolean) ? Object.fromEntries(config.ground.map((g,i) => [`terreno:campoCana:${g.state}`, fontes[i]!] )) : {};
  return { ...base, texturas: { ...base.texturas, ...urlsDaPrevia, ...terrenos } };
}
