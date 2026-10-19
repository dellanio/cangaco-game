/**
 * J-SAVE-GRAVACAO-E-HASH — HARNESS: `window.__cangaco.gravacao()` (a gravacao da partida em curso,
 * como texto JSON) e `window.__cangaco.hashDoEstado()`. A ponte `__cangaco` nasce no render, depois
 * da sessao; por isso o `main.ts` chama `tentar()` a cada quadro ate ela existir. Nao usar em jogo.
 */
import { hashDoEstado } from './sim/hash-do-estado';
import type { Sessao } from './sessao';

export function criarPonteDeGravacao(sessao: Sessao): { tentar(): void } {
  let ligada = false;
  // J-TELA-SALA-POR-LINK: o historico (tick -> hash) de TODO passo, ligado so quando o roteiro pede
  let historia: Record<number, string> | null = null;
  return {
    tentar() {
      if (ligada || typeof window === 'undefined' || window.__cangaco === undefined) return;
      Object.assign(window.__cangaco, {
        gravacao: (): string => JSON.stringify(sessao.gravador()?.gravacao() ?? null),
        hashDoEstado: (): string => hashDoEstado(sessao.estado),
        // J-TELA-SALA-POR-LINK: o tick e o hash do MESMO estado, lidos juntos (o roteiro da sala compara as duas paginas por tick)
        registrarHashesPorTick: (): void => {
          if (historia !== null) return;
          const h: Record<number, string> = {};
          historia = h;
          sessao.aoMudar((e) => { h[e.tick] = hashDoEstado(e); });
        },
        hashesPorTick: (): Record<number, string> => historia ?? {},
        tickEHash: (): { tick: number; hash: string } => ({ tick: sessao.estado.tick, hash: hashDoEstado(sessao.estado) }),
      });
      ligada = true;
    },
  };
}
