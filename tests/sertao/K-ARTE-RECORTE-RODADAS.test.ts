// As rodadas de arte do recorte: a mesma cena em todas, as doze vistas guardadas com o estado lido do jogo e as notas da ultima.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const PASTA = 'docs/propostas/evidencias/recorte';
const SITUACOES = ['vila', 'luta'] as const;
const NOTAS = ['silhueta', 'materiais', 'luz', 'legibilidade', 'assentamento', 'identidade', 'vida'] as const;
const ZOOMS = [80, 44, 22];
interface Vista { readonly arquivo: string; readonly clima: string; readonly leitura: string; readonly pxPorCelula: number; readonly sha256: string }
interface Rodada {
  readonly arvoreLimpa: boolean; readonly semente: number; readonly placa: string; readonly cena: { readonly tick: number; readonly hash: string };
  readonly custo: { readonly chamadas: number; readonly triangulos: number }; readonly filme: { readonly arquivo: string } | null;
  readonly vistas: readonly Vista[]; readonly erros: readonly string[]; readonly falhas: readonly string[];
}
interface Critica { readonly vistas: Record<string, { readonly notas: Record<string, number>; readonly sinal: string; readonly piorDefeito: string; readonly onde: string }> }
const lerJson = <T>(arquivo: string): T => JSON.parse(readFileSync(arquivo, 'utf8')) as T;
const rodadas = existsSync(PASTA) ? readdirSync(PASTA).filter((n) => /^rodada-\d+$/.test(n)).sort((a, b) => Number(a.slice(7)) - Number(b.slice(7))) : [];

describe('K-ARTE-RECORTE-RODADAS', () => {
  it('ha pelo menos duas rodadas, com a vila e a luta em cada uma', () => {
    expect(rodadas.length).toBeGreaterThanOrEqual(2);
    for (const r of rodadas) for (const s of SITUACOES) expect(existsSync(`${PASTA}/${r}/${s}/vistas.json`), `${r}/${s}`).toBe(true);
  });

  for (const s of SITUACOES) {
    it(`${s}: as doze vistas de cada rodada existem, conferem e mostram a mesma cena`, () => {
      const lidas = rodadas.map((r) => ({ r, v: lerJson<Rodada>(`${PASTA}/${r}/${s}/vistas.json`) }));
      for (const { r, v } of lidas) {
        expect(v.vistas.map((x) => `${x.clima} ${String(x.pxPorCelula)} ${x.leitura}`).sort(), r).toEqual(
          ['seca', 'chuva'].flatMap((c) => ZOOMS.flatMap((z) => ['cor', 'cinza'].map((l) => `${c} ${String(z)} ${l}`))).sort());
        for (const x of v.vistas) {
          const arquivo = `${PASTA}/${r}/${s}/${x.arquivo}`;
          expect(createHash('sha256').update(readFileSync(arquivo)).digest('hex'), arquivo).toBe(x.sha256);
          expect(lerJson<{ hash: string; tick: number; clima: string }>(`${arquivo}.json`), arquivo).toMatchObject({ hash: v.cena.hash, tick: v.cena.tick, clima: x.clima });
        }
        expect({ erros: v.erros, falhas: v.falhas, limpa: v.arvoreLimpa }, r).toEqual({ erros: [], falhas: [], limpa: true });
        expect(existsSync(`${PASTA}/${r}/${s}/${v.filme?.arquivo ?? 'sem-filme'}`), `${r}: filme`).toBe(true);
      }
      expect(new Set(lidas.map(({ v }) => `${String(v.semente)} ${String(v.cena.tick)} ${v.cena.hash}`)).size, 'a mesma cena em toda rodada').toBe(1);
      // o orcamento da Fase 0 da proposta tecnica, na partida andando
      expect(lidas.at(-1)!.v.custo.triangulos).toBeLessThanOrEqual(180_000);
    });

    it(`${s}: cada vista da ultima rodada tem as sete notas em 8 ou mais, com sinal e pior defeito`, () => {
      const ultima = rodadas.at(-1)!;
      const v = lerJson<Rodada>(`${PASTA}/${ultima}/${s}/vistas.json`);
      const c = lerJson<Critica>(`${PASTA}/${ultima}/${s}/critica.json`);
      expect(Object.keys(c.vistas).sort()).toEqual(v.vistas.map((x) => x.arquivo).sort());
      for (const [arquivo, x] of Object.entries(c.vistas)) {
        expect(Object.keys(x.notas).sort(), arquivo).toEqual([...NOTAS].sort());
        for (const [nome, nota] of Object.entries(x.notas)) expect(nota, `${arquivo} ${nome}`).toBeGreaterThanOrEqual(8);
        for (const texto of [x.sinal, x.piorDefeito, x.onde]) expect(texto.length, arquivo).toBeGreaterThan(8);
      }
    });
  }
});
