import type { Unidade } from '../sim/state';

export function legendaDaUnidade(u: Pick<Unidade, 'tipo' | 'fsm' | 'fsmData'>, temAsset: boolean): string {
  const name = temAsset ? u.tipo : `sem asset 3D: ${u.tipo}`;
  return `${name} · ${u.fsm}${u.fsmData.carga ? ` · ${u.fsmData.carga}` : ''}`;
}

/** Cadência visual apenas; nunca dirige step, RNG ou o relógio da simulação. */
export function deveAnimar(decorridoMs: number, naTela: boolean, distante: boolean): boolean {
  return naTela && decorridoMs >= (distante ? 200 : 1000 / 15);
}
