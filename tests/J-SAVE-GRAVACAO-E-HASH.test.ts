/**
 * J-SAVE-GRAVACAO-E-HASH (docs/specs/multiplayer/M0-gravacao-e-hash.md). Aceite 1 a 5 e o dado do R7;
 * o 6 (CLI) mora em `tests/J-SAVE-GRAVACAO-E-HASH-cli.test.ts`, o 7 em `tools/shots/`.
 */
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { criarGravador, reproduzir } from '../src/gravacao';
import type { Gravacao } from '../src/gravacao';
import { criarSessao } from '../src/sessao';
import type { Command } from '../src/sim/commands';
import { hashDoEstado, serializacaoCanonica } from '../src/sim/hash-do-estado';
import { carregar, salvar } from '../src/sim/save';
import { createInitialState } from '../src/sim/state';
import type { GameState } from '../src/sim/state';
import { gravarEvidencia } from './helpers/evidence';
import { escaramucaDoRoteiro, roteiroDaEscaramuca, TICKS_DO_ROTEIRO } from './helpers/roteiro-de-gravacao';

const CADA = 100;
/** O `timeout` existe para o caso travar, nao afirma desempenho (CLAUDE.md §8); as corridas de 3 000 ticks demoram sob carga. */
const TETO = 120_000;
const { validarMultiplayer } = createRequire(import.meta.url)('../tools/data-rules.js') as {
  validarMultiplayer: (c: unknown, erros: string[]) => void;
};

/** Joga de `de` a `ate` ticks pela sessao, com o roteiro; devolve os checkpoints da corrida. */
function jogar(
  sessao: ReturnType<typeof criarSessao>, roteiro: ReadonlyMap<number, readonly Command[]>, de: number, ate: number,
): Array<[number, string]> {
  const pontos: Array<[number, string]> = [];
  for (let t = de + 1; t <= ate; t += 1) {
    for (const c of roteiro.get(t) ?? []) sessao.enviar(c);
    sessao.passo();
    if (t % CADA === 0) pontos.push([t, hashDoEstado(sessao.estado)]);
  }
  return pontos;
}

describe('J-SAVE-GRAVACAO-E-HASH', () => {
  it('aceite 1 — o hash e puro, canonico e enxerga mudanca', () => {
    const s = createInitialState(7);
    expect(hashDoEstado(s)).toBe(hashDoEstado(s));
    expect(hashDoEstado(s)).toMatch(/^[0-9a-f]{16}$/);
    const inverter = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).reverse()) as T;
    const primeiro = s.unidades.ordem[0]!;
    const embaralhado: GameState = {
      ...inverter(s),
      unidades: { ...s.unidades, porId: inverter({ ...s.unidades.porId, [primeiro]: inverter(s.unidades.porId[primeiro]!) }) },
    };
    expect(hashDoEstado(embaralhado)).toBe(hashDoEstado(s));
    // mudar um numero muda o hash: o rng, a posicao de uma unidade, um item do estoque
    expect(hashDoEstado({ ...s, rng: JSON.parse(JSON.stringify(s.rng, (k, v: unknown) => (typeof v === 'number' && k !== '' ? v + 1 : v))) as typeof s.rng }))
      .not.toBe(hashDoEstado(s));
    const movida: GameState = {
      ...s,
      unidades: { ...s.unidades, porId: { ...s.unidades.porId, [primeiro]: { ...s.unidades.porId[primeiro]!, gx: s.unidades.porId[primeiro]!.gx + 1 } } },
    };
    expect(hashDoEstado(movida)).not.toBe(hashDoEstado(s));
    const armazem = s.predios.ordem.find((id) => s.predios.porId[id]?.estado === 'completo')!;
    const p = s.predios.porId[armazem]!;
    if (p.estado !== 'completo') throw new Error('esperava predio completo');
    const mais = { ...p, estoque: { ...p.estoque, saida: { ...p.estoque.saida, stone: (p.estoque.saida['stone'] ?? 0) + 1 } } };
    expect(hashDoEstado({ ...s, predios: { ...s.predios, porId: { ...s.predios.porId, [armazem]: mais } } })).not.toBe(hashDoEstado(s));
    // events nao entram
    expect(hashDoEstado({ ...s, events: [{ type: 'tick-advanced', tick: 99 }] })).toBe(hashDoEstado(s));
    // undefined e omitido, como no JSON do save; array e na ordem
    expect(serializacaoCanonica({ b: 1, a: undefined, c: [2, 1] })).toBe('{"b":1,"c":[2,1]}');
  });

  it('o hash de 64 bits e o FNV-1a de 64 bits (conferido contra BigInt)', () => {
    const fnv = (t: string): string => {
      let h = 0xcbf29ce484222325n;
      for (let i = 0; i < t.length; i += 1) h = ((h ^ BigInt(t.charCodeAt(i))) * 0x100000001b3n) & 0xffffffffffffffffn;
      return h.toString(16).padStart(16, '0');
    };
    for (const estado of [createInitialState(1), createInitialState(2)]) {
      const { events: _e, ...resto } = estado;
      expect(hashDoEstado(estado)).toBe(fnv(serializacaoCanonica(resto)));
    }
  });

  describe('a partida de 3 000 ticks', { timeout: TETO }, () => {
    const s0 = escaramucaDoRoteiro();
    const roteiro = roteiroDaEscaramuca(s0);
    const gravador = criarGravador(s0);
    const sessao = criarSessao(s0, { gravador });
    const t0 = Date.now();
    const original = jogar(sessao, roteiro, 0, TICKS_DO_ROTEIRO);
    const ms = Date.now() - t0;
    const gravacao = gravador.gravacao();

    it('o roteiro tem comandos de verdade e tick sem comando nao ocupa espaco', () => {
      expect(gravacao.entradas.length).toBe(roteiro.size);
      expect(gravacao.entradas.length).toBeGreaterThan(5);
      expect(new Set(gravacao.entradas.map((e) => e.comandos[0]!.type)).size).toBeGreaterThan(4);
    });

    it('aceite 2 — a reproducao da o mesmo hash em todo checkpoint', () => {
      const pontos: Array<[number, string]> = [];
      const fim = reproduzir(gravacao, { ateTick: TICKS_DO_ROTEIRO, aCadaTicks: CADA, aoCheckpoint: (t, h) => pontos.push([t, h]) });
      expect(pontos).toEqual(original);
      expect(pontos.length).toBe(TICKS_DO_ROTEIRO / CADA);
      expect(hashDoEstado(fim)).toBe(hashDoEstado(sessao.estado));
      // a gravacao viaja como texto
      const texto = JSON.parse(JSON.stringify(gravacao)) as Gravacao;
      const pontos2: Array<[number, string]> = [];
      reproduzir(texto, { ateTick: TICKS_DO_ROTEIRO, aCadaTicks: CADA, aoCheckpoint: (t, h) => pontos2.push([t, h]) });
      expect(pontos2).toEqual(original);
    }, TETO);

    it('aceite 3 — a guarda acusa: trocar o gx de um comando gravado diverge a partir dele', () => {
      const i = gravacao.entradas.findIndex((e) => e.comandos[0]!.type === 'MoveUnits');
      expect(i).toBeGreaterThanOrEqual(0);
      const entrada = gravacao.entradas[i]!;
      const cmd = entrada.comandos[0]!;
      if (cmd.type !== 'MoveUnits') throw new Error('esperava MoveUnits');
      const trocada: Gravacao = {
        ...gravacao,
        entradas: gravacao.entradas.map((e, k) =>
          (k === i ? { ...e, comandos: [{ ...cmd, destino: { ...cmd.destino, gx: cmd.destino.gx + 3 } }] } : e)),
      };
      const pontos: Array<[number, string]> = [];
      reproduzir(trocada, { ateTick: TICKS_DO_ROTEIRO, aCadaTicks: CADA, aoCheckpoint: (t, h) => pontos.push([t, h]) });
      const primeiro = pontos.find(([, h], k) => h !== original[k]![1]);
      expect(primeiro).toBeDefined();
      expect(primeiro![0]).toBeGreaterThanOrEqual(entrada.tick);
    }, TETO);

    it('aceite 5 — dados trocados: a gravacao e recusada com o motivo', () => {
      const outra: Gravacao = { ...gravacao, hashDosDados: '00000000' };
      expect(() => reproduzir(outra, { ateTick: 10, aCadaTicks: 10, aoCheckpoint: () => undefined })).toThrow(/dados mudaram/);
    });

    it('evidencia de custo (nao e assercao)', () => {
      const t = Date.now();
      for (let i = 0; i < 20; i += 1) hashDoEstado(sessao.estado);
      gravarEvidencia('J-SAVE-GRAVACAO-E-HASH', {
        ticks: TICKS_DO_ROTEIRO,
        corridaMs: ms,
        hashMsPorChamada: (Date.now() - t) / 20,
        entradas: gravacao.entradas.length,
        checkpoints: original,
      });
    });
  });

  it('aceite 4 — load no meio: 1 500 + save + load + 1 500 = a corrida sem interrupcao', () => {
    const s0 = escaramucaDoRoteiro();
    const roteiro = roteiroDaEscaramuca(s0);
    const direta = criarSessao(s0);
    const pontosDiretos = jogar(direta, roteiro, 0, 3000);

    const a = criarSessao(s0);
    jogar(a, roteiro, 0, 1500);
    const b = criarSessao(carregar(salvar(a.estado)));
    const pontosB = jogar(b, roteiro, 1500, 3000);
    expect(hashDoEstado(b.estado)).toBe(hashDoEstado(direta.estado));
    expect(pontosB).toEqual(pontosDiretos.filter(([t]) => t > 1500));
  }, TETO);

  it('aceite 4b — substituir() refaz o gravador com o estado carregado como inicial', () => {
    const s0 = escaramucaDoRoteiro();
    const roteiro = roteiroDaEscaramuca(s0);
    const sessao = criarSessao(s0, { gravador: criarGravador(s0), novoGravador: (e) => criarGravador(e) });
    jogar(sessao, roteiro, 0, 400);
    const salvo = salvar(sessao.estado);
    jogar(sessao, roteiro, 400, 600);
    const alvo = hashDoEstado(sessao.estado);
    sessao.substituir(carregar(salvo));
    expect(sessao.gravador()!.gravacao().entradas).toEqual([]);
    jogar(sessao, roteiro, 400, 600);
    const fim = reproduzir(sessao.gravador()!.gravacao(), { ateTick: 600, aCadaTicks: 100, aoCheckpoint: () => undefined });
    expect(hashDoEstado(fim)).toBe(alvo);
  });

  it('R7 — data/multiplayer.json: hashACadaTicks inteiro > 0', () => {
    const ok: string[] = [];
    validarMultiplayer({ hashACadaTicks: 10, atrasoTicks: 2, esperaAvisoMs: 1000, salaOciosaMinutos: 120, salaDepoisDoFimMinutos: 10, mensagemMaxBytes: 16384, mensagensPorSegundoMax: 40, quedaToleradaSegundos: 60, juizAtrasoMaxTicks: 50, pausaMaxSegundos: 120, pausasPorPartida: 3, equilibrio: { raioTiles: 26, tolerancia: 0.1 } }, ok);
    expect(ok).toEqual([]);
    for (const c of [{ hashACadaTicks: 0 }, { hashACadaTicks: -1 }, { hashACadaTicks: 1.5 }, {}, undefined]) {
      const erros: string[] = [];
      validarMultiplayer(c, erros);
      expect(erros.length).toBeGreaterThan(0);
    }
  });
});
