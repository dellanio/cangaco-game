/**
 * J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES (docs/specs/multiplayer/M2-determinismo-entre-navegadores.md).
 * Aceite 1 (a regra do arco e a regra do dado) e 3 (a guarda do eslint acusa). O 2 e o 4 sao do harness
 * (`npm run determinismo`, `tests/J-SAVE-DETERMINISMO-harness.test.ts`).
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { noArco } from '../src/sim/combate';
import { gameData } from '../src/sim/data';
import type { Unidade } from '../src/sim/state';

const require = createRequire(import.meta.url);
const { ARQUIVOS } = require('../tools/data-schema.js') as { ARQUIVOS: string[] };
const { validarTudo } = require('../tools/data-rules.js') as { validarTudo: (d: Record<string, unknown>) => string[] };

const lerDados = (): Record<string, { aDistancia?: Record<string, unknown> } & Record<string, unknown>> =>
  Object.fromEntries(ARQUIVOS.map((n) => [n, JSON.parse(readFileSync(`data/${n}.json`, 'utf8')) as Record<string, unknown>]));

describe('J-SAVE-DETERMINISMO — aceite 1: a regra do arco com o cosseno do dado', () => {
  const unidade = (direcao: number): Unidade => ({
    id: 'u1', lado: 0, tipo: 'bowman', gx: 0, gy: 0, fsm: 'ocioso', fsmData: {}, direcao,
  } as unknown as Unidade);

  it('o cosseno vem do dado como literal e bate com Math.cos a 1e-12', () => {
    const d = gameData.combate.aDistancia;
    expect(typeof d.cosMeioArco).toBe('number');
    expect(Math.abs(d.cosMeioArco - Math.cos((d.arcoDeTiro_graus_total / 2) * (Math.PI / 180)))).toBeLessThanOrEqual(1e-12);
  });

  it('a tabela de acerto e erro no arco (a mesma do F28d) continua a mesma', () => {
    const arq = unidade(0);
    const casos: Array<[number, number, boolean]> = [
      // alvo (dx, dy) -> dentro do arco de 90 graus total para a frente da direcao 0
      [-6, -6, true], [-7, -6, false], [0, -5, true], [3, -5, true], [5, -5, true], [6, -5, false],
      [0, 5, false], [5, 0, false], [-5, 0, false],
    ];
    const dentroDe = (dx: number, dy: number): boolean => noArco(arq, { gx: dx, gy: dy });
    // a referencia e o proprio dado com Math.cos (a regra antiga): o literal nao pode mudar nenhum veredito
    const meio = (gameData.combate.aDistancia.arcoDeTiro_graus_total / 2) * (Math.PI / 180);
    for (const [dx, dy] of casos) {
      const [fx, fy] = [0, -1];
      const norma = Math.sqrt(fx * fx + fy * fy) * Math.sqrt(dx * dx + dy * dy);
      const antigo = norma !== 0 && (fx * dx + fy * dy) / norma >= Math.cos(meio) - 1e-9;
      expect(dentroDe(dx, dy), `alvo (${dx},${dy})`).toBe(antigo);
    }
    // e a borda inclusiva de 45 graus em tile inteiro segue dentro
    expect(dentroDe(5, -5)).toBe(true);
  });

  it('a regra do dado reprova um cosMeioArco errado em 1e-9 e aceita o certo', () => {
    expect(validarTudo(lerDados()).filter((e) => e.startsWith('combate/arco'))).toEqual([]);
    const dados = lerDados();
    const combat = dados['combat'] as { aDistancia: { cosMeioArco: number } };
    combat.aDistancia = { ...combat.aDistancia, cosMeioArco: combat.aDistancia.cosMeioArco + 1e-9 };
    expect(validarTudo(dados).filter((e) => e.startsWith('combate/arco')).length).toBe(1);
    combat.aDistancia = { ...combat.aDistancia, cosMeioArco: undefined as unknown as number };
    expect(validarTudo(dados).filter((e) => e.startsWith('combate/arco')).length).toBe(1);
  });
});

// timeout so contra travar (CLAUDE.md §8): roda o ESLint de verdade e estourava 5 s sob a suite inteira
describe('J-SAVE-DETERMINISMO — aceite 3: a guarda do eslint acusa', { timeout: 20_000 }, () => {
  const eslint = new ESLint();
  /** Lint de um texto "como se" fosse um arquivo de src/sim/ (sem criar arquivo no disco). */
  const regrasQueAcusam = async (codigo: string, arquivo = 'src/sim/zz-guarda-de-determinismo.ts'): Promise<string[]> => {
    const [r] = await eslint.lintText(codigo, { filePath: arquivo });
    return (r?.messages ?? []).map((m) => m.ruleId ?? 'sem-regra');
  };

  it('Math.cos(1) em src/sim/ reprova', async () => {
    expect(await regrasQueAcusam('export const x = Math.cos(1);\n')).toContain('no-restricted-properties');
  });

  it("'a'.localeCompare('b') em src/sim/ reprova", async () => {
    expect(await regrasQueAcusam("export const x = 'a'.localeCompare('b');\n")).toContain('no-restricted-syntax');
  });

  it('cada funcao transcendental do R1 reprova, e as permitidas passam', async () => {
    const proibidas = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'sinh', 'cosh', 'tanh', 'exp', 'expm1', 'log', 'log1p', 'log2', 'log10', 'pow', 'cbrt', 'hypot'];
    for (const f of proibidas) {
      expect(await regrasQueAcusam(`export const x = Math.${f}(1, 2);\n`), `Math.${f}`).toContain('no-restricted-properties');
    }
    const permitidas = ['sqrt', 'abs', 'floor', 'ceil', 'round', 'trunc', 'sign', 'min', 'max', 'imul', 'fround'];
    for (const f of permitidas) {
      expect(await regrasQueAcusam(`export const x = Math.${f}(1, 2);\n`), `Math.${f}`).toEqual([]);
    }
  });

  it('o operador ** so passa com expoente inteiro literal', async () => {
    expect(await regrasQueAcusam('export const x = 3 ** 2;\n')).toEqual([]);
    expect(await regrasQueAcusam('export const x = 3 ** 0.5;\n')).toContain('no-restricted-syntax');
    expect(await regrasQueAcusam('export const x = (n: number, e: number) => n ** e;\n')).toContain('no-restricted-syntax');
  });

  it('fora de src/sim/ a guarda nao vale (o render pode usar Math.cos)', async () => {
    expect(await regrasQueAcusam('export const x = Math.cos(1);\n', 'src/render/zz-guarda.ts')).not.toContain('no-restricted-properties');
  });
});
