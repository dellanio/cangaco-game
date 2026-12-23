// K-TELA-AUDIO-DA-PARTIDA — quantos sons curtos soam ao mesmo tempo. O teto por quadro nao segura uma batalha: dez golpes por segundo, cada
// um com meio segundo, ja sao vozes demais. Aviso passa sempre: e ele que o jogador nao pode perder.

/** `data/som.json`, secao `vozes`. */
export interface RegraDasVozes {
  /** Vozes juntas, sem contar os avisos. */
  readonly teto: number;
  /** Do mesmo som, sem contar os avisos. */
  readonly porSom: number;
  readonly avisos: readonly string[];
}

export interface Vozes {
  /** Ocupa uma voz e devolve como solta-la; `null` = nao coube. */
  entrar(id: string): (() => void) | null;
  contadores(): { readonly vivas: number; readonly pico: number; readonly cortadas: number };
}

export function criarVozes(regra: RegraDasVozes): Vozes {
  const avisos = new Set(regra.avisos);
  const porId = new Map<string, number>();
  let comuns = 0; let vivas = 0; let pico = 0; let cortadas = 0;
  return {
    entrar(id) {
      const aviso = avisos.has(id);
      const minhas = porId.get(id) ?? 0;
      if (!aviso && (comuns >= regra.teto || minhas >= regra.porSom)) { cortadas += 1; return null; }
      porId.set(id, minhas + 1);
      if (!aviso) comuns += 1;
      vivas += 1; pico = Math.max(pico, vivas);
      let solta = false;
      return () => {
        // o navegador pode avisar o fim duas vezes
        if (solta) return;
        solta = true;
        porId.set(id, (porId.get(id) ?? 1) - 1);
        if (!aviso) comuns -= 1;
        vivas -= 1;
      };
    },
    contadores: () => ({ vivas, pico, cortadas }),
  };
}
