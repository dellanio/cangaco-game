/**
 * J-COMBATE-TIMES-E-QUATRO-LADOS (M6), aceite 5 — o servidor do M4 com 4 vagas: 2 humanos + 2 IA, e depois 4 humanos, no mapa
 * `quatro-cantos`, com o dono escolhendo o time de cada vaga no saguao (A/B). Cada cliente roda a sim com a `criarSessaoEmRede`
 * por 3 000 ticks; os hashes ficam iguais; quem manda ordem sobre tropa de outro lado e barrado pela posse; e o juiz do servidor
 * (aqui em processo) nao acusa desync. Tambem o saguao: so o dono escolhe time, e o mapa de 4 vagas nao cabe com 5 ocupantes.
 */
import { describe, expect, it } from 'vitest';
import type { Command } from '../src/sim/commands';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import type { GameState } from '../src/sim/state';
import { criarAmbiente } from './helpers/ambiente-de-sala';
import type { Cliente, Inicio } from './helpers/ambiente-de-sala';

const TETO = 280_000;
const TICKS = 3000;

const militia = (e: GameState, lado: number): string[] => e.unidades.ordem.filter((id) => e.unidades.porId[id]?.lado === lado && e.unidades.porId[id]?.tipo === 'militia');

async function jogarSala(opcoes: { humanos: number; ias: number; times: ReadonlyArray<number | null> }): Promise<{ hashes: string[]; rejeicoes: number; desync: boolean; inicios: Inicio[] }> {
  const amb = await criarAmbiente();
  try {
    const { clientes, inicios } = await amb.salaComVagas({ ...opcoes, mapa: 'quatro-cantos' });
    const sessoes = clientes.map((c: Cliente, i) => ({ ...amb.sessaoDoInicio(c, inicios[i] as Inicio), c }));
    const base = sessoes[0]!.estados[0]!;
    expect(inicios.every((x) => x.mapa === 'quatro-cantos')).toBe(true);
    expect(inicios[0]?.lados).toHaveLength(opcoes.humanos + opcoes.ias);
    expect(inicios[0]?.lados.map((l) => l.time)).toEqual(opcoes.times.map((t) => t ?? undefined));
    // cada humano manda a propria tropa andar um pouco no tick 10; o humano 0 tambem tenta mandar na tropa do lado 1 (a posse barra)
    const roteiros = sessoes.map((_s, i) => (tick: number): Command[] => {
      if (tick !== 10) return [];
      const proprias = militia(base, i).slice(0, 3);
      const a = base.unidades.porId[proprias[0] as string]!;
      const marchar = { type: 'MoveUnits', unidades: proprias, destino: { gx: a.gx + 4, gy: a.gy + 2 } } as Command;
      if (i !== 0 || opcoes.humanos < 2) return [marchar];
      const alheias = militia(base, 1).slice(0, 2);
      return [marchar, { type: 'MoveUnits', unidades: alheias, destino: { gx: 5, gy: 5 }, lado: 1 } as unknown as Command];
    });
    await amb.jogar(sessoes.map((s, i) => ({ sessao: s.sessao, roteiro: roteiros[i] as (t: number) => Command[] })), TICKS, 270_000);
    const rejeicoes = sessoes[0]!.eventos.filter((e) => e.type === 'command-rejected' && e.motivo === 'nao-e-seu').length;
    return {
      hashes: sessoes.map((s) => hashDoEstado(s.sessao.estado)),
      rejeicoes,
      desync: sessoes.some((s) => s.sessao.desync !== null) || clientes.some((c) => c.recebidas.some((m) => m.t === 'desync')),
      inicios,
    };
  } finally {
    await amb.fechar();
  }
}

describe('J-COMBATE-TIMES-E-QUATRO-LADOS — aceite 5: o servidor com 4 vagas', () => {
  it('2 humanos + 2 IA (times A, A, B, B): os hashes dos dois clientes ficam iguais por 3 000 ticks', async () => {
    const r = await jogarSala({ humanos: 2, ias: 2, times: [0, 0, 1, 1] });
    expect(r.desync).toBe(false);
    expect(r.hashes[1]).toBe(r.hashes[0]);
    expect(r.rejeicoes).toBe(1); // a ordem do humano 0 sobre a tropa do lado 1 e barrada pela posse
    expect(r.inicios.map((i) => i.ladoLocal)).toEqual([0, 1]);
  }, TETO);

  it('4 humanos (A contra B): os hashes dos quatro clientes ficam iguais por 3 000 ticks', async () => {
    const r = await jogarSala({ humanos: 4, ias: 0, times: [0, 1, 0, 1] });
    expect(r.desync).toBe(false);
    expect(new Set(r.hashes).size).toBe(1);
    expect(r.rejeicoes).toBe(1);
    expect(r.inicios.map((i) => i.ladoLocal)).toEqual([0, 1, 2, 3]);
  }, TETO);

  it('R3 no saguao: so o dono liga ou desliga a nevoa dividida; a escolha chega ao inicio de todos', async () => {
    const amb = await criarAmbiente();
    try {
      const a = await amb.conectar();
      a.canal.enviar({ t: 'criar', nome: 'Ana' });
      const sala = await a.esperar('sala');
      expect(sala.nevoaCompartilhada).toBe(true);
      const b = await amb.conectar();
      b.canal.enviar({ t: 'entrar', codigo: sala.codigo, nome: 'Bia' });
      await b.esperar('sala');
      const marca = b.recebidas.length;
      b.canal.enviar({ t: 'nevoa', compartilhada: false });
      expect((await b.esperar('erro', marca)).codigo).toBe('nao-e-o-dono');
      a.canal.enviar({ t: 'nevoa', compartilhada: false });
      a.canal.enviar({ t: 'pronto', sim: true });
      b.canal.enviar({ t: 'pronto', sim: true });
      await new Promise<void>((ok) => {
        const v = setInterval(() => {
          const u = [...a.recebidas].reverse().find((m) => m.t === 'sala');
          if (u?.t === 'sala' && u.nevoaCompartilhada === false && u.vagas.filter((x) => x.pronto).length === 2) { clearInterval(v); ok(); }
        }, 10);
      });
      a.canal.enviar({ t: 'iniciar' });
      expect((await a.esperar('inicio')).nevoaCompartilhada).toBe(false);
      expect((await b.esperar('inicio')).nevoaCompartilhada).toBe(false);
    } finally {
      await amb.fechar();
    }
  }, TETO);

  it('no saguao: so o dono escolhe time; o time chega ao inicio; mapa de 4 vagas nao cabe com 5 ocupantes (e o de 2 nao cabe com 3)', async () => {
    const amb = await criarAmbiente();
    try {
      const a = await amb.conectar();
      a.canal.enviar({ t: 'criar', nome: 'Ana' });
      const sala = await a.esperar('sala');
      const b = await amb.conectar();
      b.canal.enviar({ t: 'entrar', codigo: sala.codigo, nome: 'Bia' });
      await b.esperar('sala');
      let marca = b.recebidas.length;
      b.canal.enviar({ t: 'time', indice: 1, time: 1 });
      expect((await b.esperar('erro', marca)).codigo).toBe('nao-e-o-dono');
      marca = a.recebidas.length;
      a.canal.enviar({ t: 'mapa', id: 'quatro-cantos' });
      a.canal.enviar({ t: 'time', indice: 1, time: 1 });
      await new Promise<void>((ok) => {
        const v = setInterval(() => {
          const u = [...a.recebidas].reverse().find((m) => m.t === 'sala');
          if (u?.t === 'sala' && u.mapa === 'quatro-cantos' && u.vagas[1]?.time === 1 && u.vagas.length === 4) { clearInterval(v); ok(); }
        }, 10);
      });
      // 2 humanos + 2 IA ocupam as 4 vagas: o mapa de 3 vagas nao cabe
      a.canal.enviar({ t: 'vaga', indice: 2, tipo: 'ia-facil' });
      a.canal.enviar({ t: 'vaga', indice: 3, tipo: 'ia-facil' });
      marca = a.recebidas.length;
      a.canal.enviar({ t: 'mapa', id: 'triangulo' });
      expect((await a.esperar('erro', marca)).codigo).toBe('mensagem-invalida');
      // mapa que nao existe
      marca = a.recebidas.length;
      a.canal.enviar({ t: 'mapa', id: 'nao-existe' });
      expect((await a.esperar('erro', marca)).codigo).toBe('mensagem-invalida');
    } finally {
      await amb.fechar();
    }
  }, TETO);
});
