/**
 * J-SAVE-GRAVACAO-E-HASH — HARNESS: `window.__cangaco.gravacao()` (a gravacao da partida em curso,
 * como texto JSON) e `window.__cangaco.hashDoEstado()`. A ponte `__cangaco` nasce no render, depois
 * da sessao; por isso o `main.ts` chama `tentar()` a cada quadro ate ela existir. Nao usar em jogo.
 */
import { hashDoEstado } from './sim/hash-do-estado';
import type { Sessao } from './sessao';

export function criarPonteDeGravacao(sessao: Sessao): { tentar(): void } {
  let ligada = false;
  return {
    tentar() {
      if (ligada || typeof window === 'undefined' || window.__cangaco === undefined) return;
      Object.assign(window.__cangaco, {
        gravacao: (): string => JSON.stringify(sessao.gravador()?.gravacao() ?? null),
        hashDoEstado: (): string => hashDoEstado(sessao.estado),
      });
      ligada = true;
    },
  };
}
