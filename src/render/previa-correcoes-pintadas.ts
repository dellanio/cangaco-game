import config from '../../data/previa-correcoes-pintadas.json';
import { estadoDaFonte, configDasFontes } from './fontes-naturais';
export const configDaPrevia = config;
export type RecursosDaPrevia = Readonly<Record<string, { readonly tipo: string; readonly quantidade: number }>>;
export function previaSolicitada(busca: string, dev: boolean): boolean {
  const q = new URLSearchParams(busca);
  return dev && q.get('arte') === 'pintada' && q.get('previaCorrecoes') === '1';
}
export function previaDisponivel(mapa: string, urls: Readonly<Record<string,string>>, carregada: (key: string) => boolean): boolean {
  const chaves = config.objects.flatMap(o => o.phases ? configDasFontes.estados.map(fase => 'serra-oeste:'+o.resource+':'+fase) : [o.key]);
  return mapa === config.mapId && chaves.every(key => Boolean(urls[key]) && carregada(key));
}
export function desenhosDaPrevia(recursos: RecursosDaPrevia, rendimentos: Readonly<Record<string,number>>) {
  return config.objects.flatMap(o => {
    if (!o.tile) return [{ ...o, fase: 'permanente' }];
    const r = recursos[o.tile];
    if (!r || r.tipo !== o.resource || r.quantidade <= 0) return [];
    if (!o.phases) return [{ ...o, fase: 'intacta-provisoria' }];
    const fase = estadoDaFonte(r.quantidade, rendimentos[r.tipo]!);
    return fase ? [{ ...o, key: `serra-oeste:${r.tipo}:${fase}`, fase }] : [];
  });
}
export function tileDaPrevia(chave: string): boolean {
  return Object.values(config.regions).some(tiles => tiles.includes(chave));
}
/** Apenas cor de tile: a textura e os sulcos continuam exatamente os do milho. */
export function tintDoChaoNaPrevia(chao: string, ativo: boolean, urls: Readonly<Record<string,string>>): number {
  const fontesComuns = config.ground.every(g => Boolean(urls[`terreno:campoArado:${g.state}`]) && urls[`terreno:campoCana:${g.state}`] === urls[`terreno:campoArado:${g.state}`]);
  return chao === 'campoCana' && ativo && fontesComuns ? config.groundTint : config.groundWhite;
}
