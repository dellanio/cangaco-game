/**
 * J-TELA-PAUSA-E-DESISTENCIA — as regras da pausa de uma partida em rede, puras (o relogio entra por argumento). Qualquer
 * jogador pede; so uma pausa por vez; cada jogador tem `pausasPorPartida`. Despausa quem pausou, ou qualquer um depois de
 * `pausaMaxSegundos`. O servidor (`server/src/principal.ts`) aplica; a tela so mostra.
 */
export interface RegrasDaPausa {
  readonly pausaMaxSegundos: number;
  readonly pausasPorPartida: number;
}

export interface EstadoDaPausa {
  /** O lado que pausou, ou `null` com a partida correndo. */
  readonly pausadoPor: number | null;
  readonly desdeMs: number | null;
  /** Quantas pausas cada lado ja usou (a que esta em curso conta). */
  readonly usadas: Readonly<Record<number, number>>;
}

export const SEM_PAUSA: EstadoDaPausa = { pausadoPor: null, desdeMs: null, usadas: {} };

export type MotivoDeRecusaDaPausa = 'ja-pausada' | 'sem-pausas' | 'nao-esta-pausada' | 'so-quem-pausou';

export type ResultadoDaPausa =
  | { readonly ok: true; readonly estado: EstadoDaPausa }
  | { readonly ok: false; readonly motivo: MotivoDeRecusaDaPausa };

export function pedirPausa(estado: EstadoDaPausa, lado: number, agoraMs: number, regras: RegrasDaPausa): ResultadoDaPausa {
  if (estado.pausadoPor !== null) return { ok: false, motivo: 'ja-pausada' };
  const usadas = estado.usadas[lado] ?? 0;
  if (usadas >= regras.pausasPorPartida) return { ok: false, motivo: 'sem-pausas' };
  return { ok: true, estado: { pausadoPor: lado, desdeMs: agoraMs, usadas: { ...estado.usadas, [lado]: usadas + 1 } } };
}

/** A pausa passou do tempo maximo: qualquer jogador pode despausar. */
export function pausaVenceu(estado: EstadoDaPausa, agoraMs: number, regras: RegrasDaPausa): boolean {
  return estado.pausadoPor !== null && estado.desdeMs !== null && agoraMs - estado.desdeMs >= regras.pausaMaxSegundos * 1000;
}

export function despausar(estado: EstadoDaPausa, lado: number, agoraMs: number, regras: RegrasDaPausa): ResultadoDaPausa {
  if (estado.pausadoPor === null) return { ok: false, motivo: 'nao-esta-pausada' };
  if (estado.pausadoPor !== lado && !pausaVenceu(estado, agoraMs, regras)) return { ok: false, motivo: 'so-quem-pausou' };
  return { ok: true, estado: { pausadoPor: null, desdeMs: null, usadas: estado.usadas } };
}
