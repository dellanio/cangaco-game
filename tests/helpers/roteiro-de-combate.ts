/**
 * J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES — a partida de combate que vira a gravacao de 20 minutos
 * (`tests/fixtures/gravacao-combate-20min.json`): escaramuca sem paz, o jogador marcha e ataca a vila da IA
 * (que defende com cabras e bodoqueiros), e o roteiro reage ao estado VIVO para a briga continuar:
 * os comandos sao gravados concretos, entao a reproducao nao precisa do roteiro.
 */
import { criarGravador } from '../../src/gravacao';
import type { Gravacao } from '../../src/gravacao';
import { criarSessao } from '../../src/sessao';
import { criarEscaramuca } from '../../src/sim/cenario';
import type { Command } from '../../src/sim/commands';
import { gameData } from '../../src/sim/data';
import { ID_DA_ESCOLA, LADO_DA_IA, LADO_DO_JOGADOR } from '../../src/sim/state';
import type { GameState } from '../../src/sim/state';
import { roteiroDaEscaramuca } from './roteiro-de-gravacao';

export const TICKS_DO_COMBATE = 12_000;

export interface RelatorioDoCombate {
  readonly gravacao: Gravacao;
  /** Quantas vezes cada evento de combate apareceu na corrida (prova de que o combate aconteceu). */
  readonly eventos: Readonly<Record<string, number>>;
  readonly sobreviventes: { readonly jogador: number; readonly ia: number };
}

const militares = (s: GameState, lado: number): string[] =>
  s.unidades.ordem.filter((id) => {
    const u = s.unidades.porId[id];
    return u !== undefined && u.lado === lado && (u.tipo === 'militia' || u.tipo === 'bowman');
  });

const maisPerto = (s: GameState, de: string, ids: readonly string[], posicao: (id: string) => { gx: number; gy: number } | undefined): string | undefined => {
  const u = s.unidades.porId[de];
  if (u === undefined) return undefined;
  let melhor: string | undefined;
  let d2 = Infinity;
  for (const id of ids) {
    const p = posicao(id);
    if (p === undefined) continue;
    const d = (p.gx - u.gx) * (p.gx - u.gx) + (p.gy - u.gy) * (p.gy - u.gy);
    if (d < d2) { d2 = d; melhor = id; }
  }
  return melhor;
};

export function gravarCombate(ticks: number = TICKS_DO_COMBATE): RelatorioDoCombate {
  const s0 = criarEscaramuca(gameData.economia.estadoInicial.semente, gameData, { pazMinBase: 0 });
  const gravador = criarGravador(s0);
  const sessao = criarSessao(s0, { gravador });
  // a abertura economica do roteiro base (construir, rua, treinar), so os primeiros 400 ticks
  const abertura = roteiroDaEscaramuca(s0);
  const eventos: Record<string, number> = {};
  const escola = s0.predios.ordem.find((id) => s0.predios.porId[id]?.tipo === ID_DA_ESCOLA);

  for (let t = 1; t <= ticks; t += 1) {
    const s = sessao.estado;
    const comandos: Command[] = t <= 400 ? [...(abertura.get(t) ?? [])] : [];
    if (t > 400 && t % 150 === 0) {
      const meus = militares(s, LADO_DO_JOGADOR).filter((id) => s.unidades.porId[id]?.tipo === 'militia');
      const deles = s.unidades.ordem.filter((id) => s.unidades.porId[id]?.lado === LADO_DA_IA && militares(s, LADO_DA_IA).includes(id));
      const predios = s.predios.ordem.filter((id) => s.predios.porId[id]?.lado === LADO_DA_IA);
      if (meus.length > 0) {
        const lider = meus[0]!;
        const fase = (t / 150) % 4;
        const inimigo = maisPerto(s, lider, deles, (id) => s.unidades.porId[id]);
        const predio = maisPerto(s, lider, predios, (id) => s.predios.porId[id]);
        if (fase === 0 && inimigo !== undefined) {
          const alvo = s.unidades.porId[inimigo]!;
          comandos.push({ type: 'MoveUnits', unidades: meus, destino: { gx: alvo.gx, gy: alvo.gy } });
        } else if (fase === 1 && inimigo !== undefined) {
          comandos.push({ type: 'AttackUnit', unidades: meus, alvo: inimigo });
        } else if (fase === 2 && predio !== undefined) {
          comandos.push({ type: 'AttackBuilding', unidades: meus, predio });
        } else if (fase === 3 && meus.length > 3) {
          comandos.push({ type: 'StormAttack', unidades: meus });
        }
      }
    }
    if (escola !== undefined && t % 1000 === 500) comandos.push({ type: 'EnqueueTraining', predio: escola, unidade: 'laborer' });
    for (const c of comandos) sessao.enviar(c);
    sessao.passo();
    for (const e of sessao.estado.events) {
      if (e.type !== 'tick-advanced') eventos[e.type] = (eventos[e.type] ?? 0) + 1;
    }
  }
  const fim = sessao.estado;
  return {
    gravacao: gravador.gravacao(),
    eventos,
    sobreviventes: { jogador: militares(fim, LADO_DO_JOGADOR).length, ia: militares(fim, LADO_DA_IA).length },
  };
}
