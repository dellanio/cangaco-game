// A placa sobre a casa parada diz a causa da regra: conferida passo a passo contra o estoque, a gente e o ciclo da propria simulacao.
import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/sim/commands';
import { gameData } from '../../src/sim/data';
import type { GameState, PredioCompleto } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { criarRecorte } from '../../src/three/sertao/recorte';
import { abrirTela } from './apoio';

/** Passos com o ciclo no mesmo ponto a partir dos quais a casa tem de se explicar. */
const JA_DEVIA_DIZER = 40;
const oficinas = (s: GameState): PredioCompleto[] => s.predios.ordem.map((id) => s.predios.porId[id]!).filter((p): p is PredioCompleto => p.estado === 'completo' && p.producao !== null && gameData.producao.receitas[p.tipo] !== undefined);
const doTipo = (s: GameState, tipo: string): PredioCompleto => oficinas(s).find((p) => p.tipo === tipo)!;

/** O que a placa afirma tem de ser verdade no estado; devolve a frase que nao for. */
function mentira(s: GameState, p: PredioCompleto, placa: string): string | null {
  const [causa, mercadoria] = placa.split(':') as [string, string | undefined];
  const receita = gameData.producao.receitas[p.tipo]!;
  const quem = p.ocupante === null ? undefined : s.unidades.porId[p.ocupante];
  if (causa === 'pausado') return p.pausado ? null : 'nao esta pausada';
  if (causa === 'sem-gente') return quem === undefined ? null : 'tem gente';
  if (causa === 'falta') {
    const pede = receita.entra[mercadoria!];
    if (pede === undefined) return receita.colheita == null ? `${mercadoria!} nao entra na receita` : null;
    return (p.estoque.entrada[mercadoria!] ?? 0) < pede ? null : `tem ${mercadoria!}`;
  }
  if (causa === 'cheia') return (p.estoque.saida[mercadoria!] ?? 0) >= gameData.producao.estoqueInternoPorPredio.saida ? null : `ainda cabe ${mercadoria!}`;
  return `placa desconhecida ${placa}`;
}

/** Anda a vila com a tela aberta e as ordens dadas; devolve as placas vistas em cada tipo de casa e todo desacordo. */
function andar(inicio: GameState, passos: number, ordens: (s: GameState) => readonly Command[]): { vistas: Map<string, Set<string>>; desacordos: string[]; fim: GameState } {
  const t = abrirTela(0, 34, 34);
  const vistas = new Map<string, Set<string>>();
  const desacordos: string[] = [];
  const igual = new Map<string, { progresso: number; ha: number }>();
  let s = inicio;
  t.passo(s);
  for (let i = 0; i < passos; i += 1) {
    s = step(s, ordens(s));
    t.passo(s);
    for (const p of oficinas(s)) {
      const antes = igual.get(p.id);
      const progresso = p.producao!.progresso;
      const ha = antes?.progresso === progresso ? antes.ha + 1 : 0;
      igual.set(p.id, { progresso, ha });
      const placa = t.mundo.placas.noAlto.get(p.id);
      if (placa === undefined) continue;
      vistas.set(p.tipo, (vistas.get(p.tipo) ?? new Set()).add(placa));
      const erro = mentira(s, p, placa);
      if (erro !== null) desacordos.push(`passo ${String(s.tick)}, ${p.tipo}: a placa diz ${placa}, mas ${erro}`);
      if (!p.pausado && ha === 0 && antes !== undefined) desacordos.push(`passo ${String(s.tick)}, ${p.tipo}: a placa diz ${placa} com o ciclo andando`);
    }
    // e o contrario: oficina de insumo com o ciclo parado ha muito tempo, sem placa, deixou o jogador sem resposta
    for (const p of oficinas(s)) {
      const quem = p.ocupante === null ? undefined : s.unidades.porId[p.ocupante];
      const comendo = quem !== undefined && !['esperando_insumo', 'saida_cheia'].includes(quem.fsm);
      if (gameData.producao.receitas[p.tipo]!.colheita != null || comendo || igual.get(p.id)!.ha < JA_DEVIA_DIZER) continue;
      if (!t.mundo.placas.noAlto.has(p.id)) desacordos.push(`passo ${String(s.tick)}, ${p.tipo}: parada ha ${String(igual.get(p.id)!.ha)} passos (${quem?.fsm ?? 'vazia'}) sem placa`);
    }
  }
  t.mundo.descartar();
  return { vistas, desacordos, fim: s };
}

describe('K-ARTE-RECORTE-SEM-TEXTO a causa desenhada e a causa da regra', () => {
  it('moinho pausado: a placa da pausa no moinho e a falta de fuba na padaria; solto, as duas somem', () => {
    const s0 = criarRecorte(1);
    const moinho = doTipo(s0, 'mill').id;
    const r = andar(s0, 1500, (s) => (s.tick === 30 ? [{ type: 'SetBuildingPaused', predio: moinho, pausado: true }] : s.tick === 900 ? [{ type: 'SetBuildingPaused', predio: moinho, pausado: false }] : []));
    expect(r.desacordos).toEqual([]);
    expect([...r.vistas.get('mill') ?? []]).toContain('pausado');
    expect([...r.vistas.get('bakery') ?? []]).toContain('falta:flour');
  }, 60_000);

  it('armazem que nao aceita cuscuz: a padaria enche e a placa mostra o cuscuz empilhado', () => {
    const s0 = criarRecorte(1);
    const padaria = doTipo(s0, 'bakery');
    // cinco na saida e ninguem para levar: e o teto da gaveta
    const cheia: PredioCompleto = { ...padaria, estoque: { entrada: { ...padaria.estoque.entrada, flour: 5 }, saida: { ...padaria.estoque.saida, loaves: gameData.producao.estoqueInternoPorPredio.saida } } };
    const semCarregador = s0.unidades.ordem.filter((id) => s0.unidades.porId[id]!.tipo !== 'serf');
    const inicio: GameState = {
      ...s0, predios: { ...s0.predios, porId: { ...s0.predios.porId, [cheia.id]: cheia } },
      unidades: { porId: Object.fromEntries(semCarregador.map((id) => [id, s0.unidades.porId[id]!])), ordem: semCarregador },
    };
    const r = andar(inicio, 400, () => []);
    expect(r.desacordos).toEqual([]);
    expect([...r.vistas.get('bakery') ?? []]).toContain('cheia:loaves');
  }, 60_000);

  it('casa sem quem trabalhe: a placa do chapeu vazio', () => {
    const s0 = criarRecorte(1);
    const ficam = s0.unidades.ordem.filter((id) => s0.unidades.porId[id]!.tipo !== 'farmer');
    const r = andar({ ...s0, unidades: { porId: Object.fromEntries(ficam.map((id) => [id, s0.unidades.porId[id]!])), ordem: ficam } }, 200, () => []);
    expect(r.desacordos).toEqual([]);
    expect([...r.vistas.get('farm') ?? []]).toEqual(['sem-gente']);
  }, 60_000);
});
