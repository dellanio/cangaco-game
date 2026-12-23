// A resposta da mao: o que aparece no quadro do gesto, antes de a regra decidir no passo seguinte. Puro, sem Three.
import type { EntradaDoMapa } from '../../../input/colocar';
import type { Command } from '../../../sim/commands';
import { gameData } from '../../../sim/data';
import type { GameData } from '../../../sim/data/types';
import type { GameState } from '../../../sim/state';
import { desenhoDaMarcha } from '../../../sim/systems/grupos';
import { direcaoDoArrasto, quemAceitaOrdem } from '../../../ui/formacao';
import type { Mao, Recibo } from '../nucleo/camada';
import type { VisaoLocal } from '../ponte/visao-local';
import { caberDoPredio } from './previa';

type SemHora = Omit<Recibo, 'desdeMs'>;

/** O sinal de uma ordem; `null` para o que a tela ja mostra de outro jeito (rua, rocado, painel). */
export function reciboDoComando(estado: GameState, visao: VisaoLocal, c: Command): SemHora | null {
  const doBando = (id: string): readonly string[] => estado.grupos?.lista.find((g) => g.id === id)?.membros ?? [];
  switch (c.type) {
    case 'MoveUnits': return { tipo: 'marchar', tropa: c.unidades, alvo: null, lote: null };
    case 'AttackUnit': return { tipo: 'atacar', tropa: c.unidades, alvo: c.alvo, lote: null };
    case 'AttackBuilding': return { tipo: 'atacar', tropa: c.unidades, alvo: c.predio, lote: null };
    case 'HaltGroup': return { tipo: 'parar', tropa: doBando(c.grupo), alvo: null, lote: null };
    case 'SplitGroup': return { tipo: 'dividir', tropa: doBando(c.grupo), alvo: null, lote: null };
    case 'LinkGroups': return { tipo: 'juntar', tropa: [...doBando(c.para), ...doBando(c.de)], alvo: null, lote: null };
    case 'StormAttack': return { tipo: 'investir', tropa: c.unidades, alvo: null, lote: null };
    case 'FeedUnits': return { tipo: 'comer', tropa: c.unidades, alvo: null, lote: null };
    case 'ConvertUnit': return { tipo: 'converter', tropa: [c.padre], alvo: c.alvo, lote: null };
    case 'PlaceBlueprint': {
      const [largo, fundo] = gameData.predios.find((p) => p.id === c.buildingId)?.tamanho ?? [1, 1];
      return { tipo: 'plantar', tropa: [], alvo: null, lote: { gx: c.gx, gy: c.gy, largo: largo!, fundo: fundo!, cabe: caberDoPredio(estado, visao, c.buildingId, c).cabe } };
    }
    default: return null;
  }
}

/** Quem estes comandos atacam ou convertem: o que a mira mostra antes do clique e exatamente o que o clique mandaria. */
export function alvoDosComandos(comandos: readonly Command[]): string | null {
  for (const c of comandos) {
    if (c.type === 'AttackUnit' || c.type === 'ConvertUnit') return c.alvo;
    if (c.type === 'AttackBuilding') return c.predio;
  }
  return null;
}

/** Duas ordens do mesmo gesto (dois bandos parando) sao um sinal so. */
export function somarRecibo(antes: Recibo | null, novo: SemHora, agoraMs: number): Recibo {
  if (antes === null || antes.desdeMs !== agoraMs || antes.tipo !== novo.tipo) return { ...novo, desdeMs: agoraMs };
  return { ...antes, tropa: [...new Set([...antes.tropa, ...novo.tropa])], alvo: antes.alvo ?? novo.alvo };
}

/** Os lugares da fileira enquanto o botao direito esta apertado e o arrasto ja escolheu a frente. */
export function fileiraDaMira(
  estado: GameState, tropa: readonly string[], mira: ReturnType<EntradaDoMapa['mira']>, colunas: number | null, dados: GameData,
): Mao['fileira'] {
  if (mira === null) return null;
  const direcao = direcaoDoArrasto(mira.de, mira.ate);
  const ids = direcao === null ? [] : quemAceitaOrdem(estado, tropa, dados);
  if (direcao === null || ids.length === 0) return null;
  return { direcao, lugares: desenhoDaMarcha(estado, ids, mira.tile, direcao, colunas ?? undefined, dados) };
}
