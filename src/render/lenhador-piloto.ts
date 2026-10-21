import type { EntradaDeCamada } from './manifesto';
import type { SpriteAnimado } from './animacao-de-unidade';
export interface PilotoDoLenhador {
  readonly entrada: EntradaDeCamada;
  readonly atlas: { readonly chave: string; readonly url: string; readonly dados: object };
}
let piloto: PilotoDoLenhador | null = null;
export function registrarPilotoDoLenhador(dados: PilotoDoLenhador | null): void { piloto = dados; }
export function pilotoDoLenhador(): PilotoDoLenhador | null { return piloto; }
export function spriteDoLenhadorPiloto(tipo: string, acao: string, direcao: string,
  distancia: number, segundos: number, temQuadro: (chave: string, quadro: string) => boolean): SpriteAnimado | null {
  if (!piloto || tipo !== 'woodcutter' || direcao !== 's') return null;
  const a = piloto.entrada.animacoes?.[acao];
  if (!a) return null;
  const q = acao === 'andar' ? Math.floor(Math.max(0, distancia) * a.quadros / (a.tilesPorCiclo ?? 1)) % a.quadros
    : Math.floor(Math.max(0, segundos) * (a.fps ?? 1)) % a.quadros;
  const frame = 'woodcutter/' + acao + '/s/' + String(q).padStart(4, '0');
  return temQuadro(piloto.atlas.chave, frame) ? { entrada: piloto.entrada, chave: piloto.atlas.chave, frame, espelhar: false } : null;
}

