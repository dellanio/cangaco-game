/** A tropa de uma onda da fase nasce em volta do ponto dela, ociosa. So o nascimento: quem chama escolhe o alvo e conta a onda. */
import type { GameState, Unidade } from '../state';
import type { GameData, OndaDaFaseData } from '../data/types';
import { condicaoCheiaDoTipo } from '../condicao';
import { tilesParaNascer } from '../fase';

export function nascerOnda(s: GameState, onda: OndaDaFaseData, dados: GameData): { readonly state: GameState; readonly nascidas: readonly Unidade[] } {
  const ocupado = new Set(s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u): u is Unidade => u !== undefined).map((u) => `${u.gx},${u.gy}`));
  const nascidas: Unidade[] = [];
  let n = s.proximoId;
  for (const tropa of onda.tropas) {
    for (const t of tilesParaNascer(s, onda.de.gx, onda.de.gy, tropa.quantidade, ocupado, dados)) {
      const id = `u${n++}`;
      nascidas.push({ id, lado: onda.lado, tipo: tropa.tipo, gx: t.gx, gy: t.gy, fsm: 'ocioso', fsmData: {}, condicao: condicaoCheiaDoTipo(tropa.tipo, dados) });
    }
  }
  const porId = { ...s.unidades.porId };
  for (const u of nascidas) porId[u.id] = u;
  return { state: { ...s, proximoId: n, unidades: { porId, ordem: [...s.unidades.ordem, ...nascidas.map((u) => u.id)] } }, nascidas };
}
