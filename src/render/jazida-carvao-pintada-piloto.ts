import config from '../../data/jazida-carvao-pintada-piloto.json';
import { ehSombraDoAsset } from './sombra-do-asset';
/** Arquitetura alternativa exclusiva do piloto DEV; sem conversoes de tipo permissivas. */
import manifesto from '../../assets/depuracao/pintados/jazida-carvao-manifesto.json';
import completo from '../../assets/sprites/buildings/pintados/coal_mine/completo.png?url';
import madeira from '../../assets/sprites/buildings/pintados/coal_mine/madeira.png?url';
import type { EntradaDeAsset, PontoFracionario } from './manifesto';
function par(valores: readonly number[]): PontoFracionario {
  if (valores.length !== 2 || valores.some(n => !Number.isFinite(n))) throw Error('Par invalido na jazida pintada');
  return [valores[0]!, valores[1]!];
}
function area(valores: readonly number[]): readonly [number, number, number, number] {
  if (valores.length !== 4 || valores.some(n => !Number.isFinite(n) || n < 0 || n > 1)
    || valores[0]! >= valores[2]! || valores[1]! >= valores[3]!) throw Error('Area invalida na jazida pintada');
  return [valores[0]!, valores[1]!, valores[2]!, valores[3]!];
}
const e = manifesto.assets[0];
if (manifesto.assets.length !== 1 || !e || e.tipo !== 'predio' || e.id !== 'coal_mine') throw Error('Entrada invalida na jazida pintada');
export const jazidaDeCarvaoPintada: EntradaDeAsset = {
  ...e, tipo: 'predio', footprint: par(e.footprint), tamanho: par(e.tamanho), anchor: par(e.anchor),
  ancoras: {
    bandeira: par(e.ancoras.bandeira), trabalho: { area: area(e.ancoras.trabalho.area) },
    estoque: { entrada: e.ancoras.estoque.entrada.map(par), saida: e.ancoras.estoque.saida.map(par) },
  },
};
export const iconesDaJazidaPintada: Readonly<Record<string, string>> = { coal_mine: completo };
export const urlsDaJazidaPintada: Readonly<Record<string, string>> = {
  [e.estados.completo]: completo, [e.estados.madeira]: madeira,
};

if (!ehSombraDoAsset(config.sombraDeContato)) throw Error("Sombra invalida da jazida");
export const sombrasDaJazidaPintada = { coal_mine: config.sombraDeContato };
