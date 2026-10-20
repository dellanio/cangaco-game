import jaguncoPintado from '../../data/jagunco-pintado-base.json';
import brutoPintado from '../../data/bruto-pintado-base.json';
import andarilhoPintado from '../../data/andarilho-pintado-base.json';
import emboscadorPintado from '../../data/emboscador-pintado-base.json';
import retirantePintado from '../../data/retirante-pintado-base.json';
import padrePintado from '../../data/padre-pintado-base.json';
import capitaoPintado from '../../data/capitao-pintado-base.json';
import vaqueiroPintado from '../../data/vaqueiro-pintado-base.json';
import ferraoPintado from '../../data/ferrao-pintado-base.json';
import aguilhadeiroPintado from '../../data/aguilhadeiro-pintado-base.json';
import fogoPintado from '../../data/cabra-fogo-pintado-base.json';
import bodoqueiroPintado from '../../data/bodoqueiro-pintado-base.json';
import valentePintado from '../../data/valente-pintado-base.json';
import gibaoPintado from '../../data/cabra-gibao-pintado-base.json';
import aprendizPintado from '../../data/aprendiz-pintado-base.json';
import ferreiroPintado from '../../data/ferreiro-pintado-base.json';
import fundidorPintado from '../../data/fundidor-pintado-base.json';
import mineiroPintado from '../../data/mineiro-pintado-base.json';
import basesPintadas from '../../data/civis-pintados-bases.json';
import { ESPELHO_DO_OESTE, assetDaCamada } from './manifesto';
import type { AnimacaoDeUnidade, Direcao, Manifesto, SpriteDaUnidade } from './manifesto';
import type { PontoEmTiles } from './interpolacao';

export function quadroDoAndar(distanciaAcumulada: number, tilesPorCiclo: number, quadros: number): number {
  return Math.floor(distanciaAcumulada / tilesPorCiclo * quadros) % quadros;
}
/** I-TELA-ANIMACAO-FORA-DE-SINCRONIA — quantos ticks a fase de uma unidade pode deslocar o laco. */
export const FASE_MAXIMA = 64;
/** A fase da unidade, em ticks: um hash estavel do id (FNV-1a), so do render. Sem ela, todo laco pelo relogio global
 *  troca de quadro junto em todas as unidades, e a vila parada respira em unissono. */
export function faseDaUnidade(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h % FASE_MAXIMA;
}
export function tempoDeAnimacao(tick: number, alfa: number): number {
  return Math.max(0, tick - 1 + Math.min(1, Math.max(0, alfa)));
}
export function quadroPeloTempo(tempoTicks: number, tickHz: number, animacao: AnimacaoDeUnidade): number {
  const quadro = Math.floor(tempoTicks * (animacao.fps ?? tickHz) / tickHz);
  return animacao.laco ? quadro % animacao.quadros : Math.min(quadro, animacao.quadros - 1);
}
/** Reposicionamentos não viram passos. Chamador também informa o salto entre ticks. */
export function somarDistancia(
  acumulada: number, anterior: PontoEmTiles | null, atual: PontoEmTiles,
  saltoMaximo: number, reposicionado = false,
): number {
  if (anterior === null || reposicionado) return acumulada;
  const distancia = Math.hypot(atual.gx - anterior.gx, atual.gy - anterior.gy);
  return distancia > saltoMaximo ? acumulada : acumulada + distancia;
}
export function depuracaoDeUnidade(busca: string): boolean {
  return tiposDeDepuracao(busca).length > 0;
}
export function tiposDeDepuracao(busca: string): readonly string[] {
  const p = new URLSearchParams(busca), vitrine = p.get('vitrine');
  const tipos = ['serf','militia','woodcutter','laborer'];
  if (vitrine && tipos.includes(vitrine)) return [vitrine];
  if (!p.has('depuracao')) return [];
  if (p.get('arte') === 'pintada') tipos.push(...basesPintadas.unidades.map((u) => u.id), ...mineiroPintado.unidades.map((u) => u.id), ...fundidorPintado.unidades.map((u) => u.id), ...ferreiroPintado.unidades.map((u) => u.id), ...aprendizPintado.unidades.map((u) => u.id), ...gibaoPintado.unidades.map((u) => u.id), ...valentePintado.unidades.map((u) => u.id), ...bodoqueiroPintado.unidades.map((u) => u.id), ...fogoPintado.unidades.map((u) => u.id), ...aguilhadeiroPintado.unidades.map((u) => u.id), ...ferraoPintado.unidades.map((u) => u.id), ...vaqueiroPintado.unidades.map((u) => u.id), ...capitaoPintado.unidades.map((u) => u.id), ...padrePintado.unidades.map((u) => u.id), ...retirantePintado.unidades.map((u) => u.id), ...emboscadorPintado.unidades.map((u) => u.id), ...andarilhoPintado.unidades.map((u) => u.id), ...brutoPintado.unidades.map((u) => u.id), ...jaguncoPintado.unidades.map((u) => u.id));
  return [...new Set((p.get('depuracao') || 'serf').split(',').filter((id) => tipos.includes(id)))];
}
export function mesclarManifestos(real: Manifesto, depuracao?: Manifesto): Manifesto {
  if (!depuracao) return real;
  const ids = new Set(depuracao.assets.map((a) => a.id));
  return { ...real, assets: [...real.assets.filter((a) => !ids.has(a.id)), ...depuracao.assets] };
}
export function chaveDoAtlas(id: string): string { return `unidade:${id}:atlas`; }
export function unidadeNaVista(
  pe: { readonly x: number; readonly y: number }, tamanho: readonly [number, number], anchor: readonly [number, number],
  vista: { readonly x: number; readonly y: number; readonly right: number; readonly bottom: number },
): boolean {
  const x = pe.x - tamanho[0] * anchor[0], y = pe.y - tamanho[1] * anchor[1];
  return x < vista.right && x + tamanho[0] > vista.x && y < vista.bottom && y + tamanho[1] > vista.y;
}
export function nomeDoQuadro(id: string, animacao: string, direcao: Direcao, quadro: number): string {
  return `${id}/${animacao}/${direcao}/${String(quadro).padStart(4, '0')}`;
}
export interface SpriteAnimado extends SpriteDaUnidade { readonly frame: string }
/** Atlas antes dos estados; só resolve quadros que o TextureManager realmente tem. */
export function spriteDoAtlas(
  manifesto: Manifesto, tipo: string, animacao: string, direcao: Direcao, quadro: number,
  temQuadro: (chave: string, frame: string) => boolean,
): SpriteAnimado | null {
  const entrada = assetDaCamada(manifesto, 'unidade', tipo);
  if (!entrada?.atlas || !entrada.animacoes?.[animacao]) return null;
  const chave = chaveDoAtlas(tipo);
  for (const [d, espelhar] of [[direcao, false], [ESPELHO_DO_OESTE[direcao], true]] as const) {
    if (!d) continue;
    const frame = nomeDoQuadro(tipo, animacao, d, quadro);
    if (temQuadro(chave, frame)) return { chave, frame, espelhar, entrada };
  }
  return null;
}
