import config from '../../data/previa-correcoes-pintadas.json';
import { estadoDaFonte, configDasFontes } from './fontes-naturais';
export const configDaPrevia = config;
export type RecursosDaPrevia = Readonly<Record<string, { readonly tipo: string; readonly quantidade: number }>>;
export function previaSolicitada(busca: string, dev: boolean): boolean {
  const q = new URLSearchParams(busca);
  return dev && q.get('arte') === 'pintada' && q.get('previaCorrecoes') === '1';
}
/** Regioes que a camada desenha. I-TELA-VISUAL-PINTADO-PADRAO: ouro e ferro viram padrao; o resto segue previa de dev. */
export type Regioes = readonly string[] | undefined;
const daRegiao = (regioes: Regioes) => (o: { readonly region: string }) => regioes === undefined || regioes.includes(o.region);
export function previaDisponivel(mapa: string, urls: Readonly<Record<string,string>>, carregada: (key: string) => boolean, regioes?: Regioes): boolean {
  const chaves = config.objects.filter(daRegiao(regioes)).flatMap(o => o.phases ? configDasFontes.estados.map(fase => 'serra-oeste:'+o.resource+':'+fase) : [o.key]);
  return mapa === config.mapId && chaves.every(key => Boolean(urls[key]) && carregada(key));
}
export function desenhosDaPrevia(recursos: RecursosDaPrevia, rendimentos: Readonly<Record<string,number>>, regioes?: Regioes) {
  return config.objects.filter(daRegiao(regioes)).flatMap(o => {
    if (!o.tile) return [{ ...o, fase: 'permanente' }];
    const r = recursos[o.tile];
    if (!r || r.tipo !== o.resource || r.quantidade <= 0) return [];
    if (!o.phases) return [{ ...o, fase: 'intacta-provisoria' }];
    const fase = estadoDaFonte(r.quantidade, rendimentos[r.tipo]!);
    return fase ? [{ ...o, key: `serra-oeste:${r.tipo}:${fase}`, fase }] : [];
  });
}
export function tileDaPrevia(chave: string, regioes?: Regioes): boolean {
  return Object.entries(config.regions).some(([regiao, tiles]) => (regioes === undefined || regioes.includes(regiao)) && tiles.includes(chave));
}
/** Os tiles das regioes pedidas (todos, se nao pedir). */
export function tilesDaPrevia(regioes?: Regioes): readonly string[] {
  return Object.entries(config.regions).filter(([regiao]) => regioes === undefined || regioes.includes(regiao)).flatMap(([, tiles]) => tiles);
}
/** Apenas cor de tile: a textura e os sulcos continuam exatamente os do milho. */
export function tintDoChaoNaPrevia(chao: string, ativo: boolean, urls: Readonly<Record<string,string>>): number {
  const fontesComuns = config.ground.every(g => Boolean(urls[`terreno:campoArado:${g.state}`]) && urls[`terreno:campoCana:${g.state}`] === urls[`terreno:campoArado:${g.state}`]);
  return chao === 'campoCana' && ativo && fontesComuns ? config.groundTint : config.groundWhite;
}
