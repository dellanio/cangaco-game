// O muro que caiu continua no chao: o alicerce liga um pano ao outro, rente, e a passagem segue aberta. Na capital a rua e calcada, a
// praca e de chao batido, e cada quadra tem o seu alinhamento.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { gameData, rawGameData } from '../../src/sim/data';
import { dadosDaFase } from '../../src/sim/fase';
import { ehTransponivel, tipoDoTile } from '../../src/sim/mapa';
import { criarPaisagem, PECAS } from '../../src/three/sertao/mundo/paisagem';
import type { Paisagem, PecaDaPaisagem } from '../../src/three/sertao/mundo/paisagem';
import { criarBeiras } from '../../src/three/sertao/mundo/formas';
import { criarCenario } from '../../src/three/sertao/mundo/cenario';
import { criarFase } from '../../src/sim/fase';
import paisagem from '../../data/paisagem-da-campanha.json';
import { validarPaisagemDaCampanha } from '../../tools/data-rules.js';
import { gravarEvidencia } from '../helpers/evidence';
import { acervoDoDisco } from './apoio';

const K = Number(process.env['CANGACO_TRANSLADO_K'] ?? 0);
const CAPITAL = 'fase-09-joao-pessoa';
const FORTE = 'fase-10-cabedelo';
const ALICERCE = ['alicerce', 'alicerce-gasto'];
const deFase = (id: string): Paisagem => { const d = dadosDaFase(id); return criarPaisagem(id, (x, z) => tipoDoTile(x, z, d) === 'rocha'); };
const ck = (x: number, z: number): string => `${String(x)},${String(z)}`;
const casasDe = (p: Paisagem): PecaDaPaisagem[] => p.pecas.filter((s) => s.assento !== undefined);
/** A frente da casa: a do lote, menos o que a quadra recuou. */
const lados = (c: PecaDaPaisagem) => { const a = c.assento!; const m = 1.5 * a.escala; return { x0: a.x - m, x1: a.x + m, z0: a.z - m, z1: a.z + m }; };

describe('K-ARTE-MURO-SEM-VAO', () => {
  it('o alicerce enche o vao de ponta a ponta entre dois panos, so onde se anda, e onde o caminho passa ele esta mais gasto', () => {
    for (const [id, x0, x1, z0, z1] of [[FORTE, 98, 99, 48, 53], [CAPITAL, 88, 88, 30, 31]] as const) {
      const p = deFase(id); const d = dadosDaFase(id);
      const cobertas = new Set(p.pecas.filter((s) => ALICERCE.includes(s.peca)).flatMap((s) => s.celulas.map(([x, z]) => ck(x, z))));
      const devidas: string[] = [];
      for (let z = z0 + K; z <= z1 + K; z += 1) for (let x = x0 + K; x <= x1 + K; x += 1) devidas.push(ck(x, z));
      expect([...cobertas].sort(), id).toEqual(devidas.sort());
      for (const c of cobertas) { const [x, z] = c.split(',').map(Number) as [number, number]; expect(ehTransponivel(x, z, d), c).toBe(true); }
      // o que encosta nas duas pontas do vao e muro
      const muro = new Set(p.pecas.filter((s) => !s.rasteira).flatMap((s) => s.celulas.map(([x, z]) => ck(x, z))));
      const pontas = id === FORTE ? [ck(98 + K, 47 + K), ck(98 + K, 54 + K)] : [ck(87 + K, 30 + K), ck(89 + K, 30 + K)];
      for (const c of pontas) expect(muro.has(c), `${id} ${c}`).toBe(true);
    }
    const doForte = deFase(FORTE).pecas.filter((s) => ALICERCE.includes(s.peca));
    expect(doForte.filter((s) => s.peca === 'alicerce').length).toBeGreaterThanOrEqual(2);
    expect(doForte.filter((s) => s.peca === 'alicerce-gasto').length).toBeGreaterThanOrEqual(1);
  });

  it('nenhum muro de fase nenhuma tem vao sem alicerce, a nao ser o portao', () => {
    for (const [id, f] of Object.entries(paisagem.fases) as [string, { muros?: { de: number[]; ate: number[] }[] }][]) {
      const d = dadosDaFase(id); const cobertas = new Set(deFase(id).pecas.flatMap((s) => s.celulas.map(([x, z]) => ck(x, z))));
      for (const m of f.muros ?? []) {
        const [x0, z0] = m.de as [number, number]; const [x1, z1] = m.ate as [number, number]; const deitado = x1 - x0 >= z1 - z0;
        const fatias = Array.from({ length: (deitado ? x1 - x0 : z1 - z0) + 1 }, (_, k) => {
          const c: [number, number][] = [];
          for (let q = deitado ? z0 : x0; q <= (deitado ? z1 : x1); q += 1) c.push(deitado ? [x0 + k, q] : [q, z0 + k]);
          return c;
        });
        const cheia = fatias.map((c) => c.some(([x, z]) => tipoDoTile(x, z, d) === 'rocha'));
        fatias.forEach((c, k) => { if (!cheia[k] && cheia.slice(0, k).includes(true) && cheia.slice(k).includes(true)) for (const [x, z] of c) expect(cobertas.has(ck(x, z)), `${id} ${ck(x, z)}`).toBe(true); });
      }
    }
  });

  it('a peca e rente ao chao em todo nivel, vai de um lado ao outro da celula, e a gasta tem menos pedra', () => {
    const { cenario } = acervoDoDisco(); const altos: Record<string, number> = {};
    for (const nome of ALICERCE) {
      expect(PECAS[nome]!.rasteira, nome).toBe(true);
      for (const [n, g] of cenario.get(nome)!.niveis.entries()) {
        g.computeBoundingBox(); const b = g.boundingBox!;
        altos[`${nome}-${String(n)}`] = b.max.y;
        expect(b.max.y, `${nome} nivel ${String(n)}`).toBeLessThanOrEqual(0.18);
        expect(b.min.x, nome).toBeLessThanOrEqual(-0.42); expect(b.max.x, nome).toBeGreaterThanOrEqual(0.42);
        expect(b.max.z - b.min.z, nome).toBeGreaterThan(1.3);
      }
    }
    gravarEvidencia('K-ARTE-MURO-SEM-VAO', altos);
  });

  it('o alicerce some debaixo de casa e de rua', () => {
    const p = deFase(FORTE); const estado = criarFase(FORTE, dadosDaFase(FORTE));
    const nomes: string[] = []; const postas: string[] = [];
    const familia = { indice: (n: string) => { nomes.push(n); return nomes.length - 1; }, usar: () => undefined, nivelDe: () => 0, limpar: () => undefined, por: (i: number, x: number, _y: number, z: number) => { if (ALICERCE.includes(nomes[i]!)) postas.push(ck(Math.floor(x), Math.floor(z))); } };
    const chao = { limpar: () => undefined, por: () => undefined, enviar: () => undefined };
    const c = criarCenario(familia as never, { cenario: new Map() } as never, { em: () => 0, nivelDaAgua: new Float32Array(0), nx: 1 } as never, p, null, chao);
    const vista = { x: 99 + K, z: 51 + K, pxPorCelula: 44, inclinacao: 52, largura: 1920, altura: 1080 };
    const ver = (estradas: Record<string, true>, casas: { x0: number; z0: number; x1: number; z1: number }[]): string[] => {
      postas.length = 0;
      c.sincronizar(estado, { conheco: () => true, vejo: () => true, geracao: 1, estradas, recursos: new Map() } as never, casas as never); c.desenhar(vista as never, 16, 0);
      return [...postas];
    };
    const todas = ver({}, []);
    expect(todas.length).toBe(6);
    expect(ver({ [ck(98 + K, 50 + K)]: true }, []).length).toBe(5);
    expect(ver({}, [{ x0: 97 + K, z0: 47 + K, x1: 101 + K, z1: 50 + K }]).length).toBeLessThanOrEqual(4);
  });

  it('a rua da capital e calcada de quadra a quadra, com beira e meio; a praca e as outras fases nao', async () => {
    vi.resetModules();
    const sim = await import('../../src/sim/data'); sim.usarDadosDaFase(CAPITAL, dadosDaFase(CAPITAL));
    const { terrenoDeRender } = await import('../../src/render/mapa');
    const { codigos, tipos } = terrenoDeRender; const { largura, altura } = sim.gameData.mapa; const d = sim.gameData;
    const p = deFase(CAPITAL);
    expect(p.ruas.length).toBeGreaterThan(10);
    const b = criarBeiras(codigos, largura, altura, (t) => (tipos as readonly string[]).indexOf(t), p.ruas);
    // no meio de cada rua ha calcamento, a uma celula do eixo ele acabou, e tudo isso e chao de andar
    for (const r of p.ruas) for (let k = 0; k + 1 < r.length; k += 1) {
      const [ax, az] = r[k]!; const [bx, bz] = r[k + 1]!; const n = Math.ceil(Math.hypot(bx - ax, bz - az));
      for (let i = 0; i <= n; i += 1) {
        const x = ax + ((bx - ax) * i) / n; const z = az + ((bz - az) * i) / n;
        expect(ehTransponivel(Math.floor(x), Math.floor(z), d), ck(x, z)).toBe(true);
        expect(b.distancia('rua', x, z), ck(x, z)).toBeLessThan(-0.6);
        expect(b.distancia('eixo', x, z), ck(x, z)).toBeLessThan(0.2);
      }
    }
    // nenhum calcamento por baixo de casa, nem no miolo da praca
    for (let z = 30 + K; z <= 100 + K; z += 1) for (let x = 56 + K; x <= 120 + K; x += 1) if (tipoDoTile(x, z, d) === 'rocha') expect(b.distancia('rua', x + 0.5, z + 0.5), ck(x, z)).toBeGreaterThan(0.2);
    for (let z = 54 + K; z < 72 + K; z += 1) for (let x = 80 + K; x < 99 + K; x += 1) expect(b.distancia('rua', x + 0.5, z + 0.5), ck(x, z)).toBeGreaterThan(0.5);
    for (const id of Object.keys(paisagem.fases)) if (id !== CAPITAL) expect(deFase(id).ruas, id).toEqual([]);
    const sem = criarBeiras(codigos, largura, altura, (t) => (tipos as readonly string[]).indexOf(t), []);
    expect(sem.distancia('rua', 61 + K, 60 + K)).toBeGreaterThan(1);
    // a areia e a terra boa nao mudam por causa da rua
    for (let i = 0; i < 400; i += 1) { const x = 40 + K + (i % 20) * 4; const z = 30 + K + Math.floor(i / 20) * 4; for (const q of ['areia', 'barro'] as const) expect(sem.distancia(q, x, z)).toBe(b.distancia(q, x, z)); }
  }, 60_000);

  it('cada quadra tem o seu recuo, ate 0,3 celula, sem casa fora do lote e sem fresta entre as da mesma quadra', () => {
    const p = deFase(CAPITAL); const casas = casasDe(p);
    expect(casas.length).toBeGreaterThan(100);
    const recuos = new Map<string, number>();
    for (const c of casas) {
      const l = lados(c);
      expect(l.x0).toBeGreaterThanOrEqual(c.x - 1.5 - 1e-6); expect(l.x1).toBeLessThanOrEqual(c.x + 1.5 + 1e-6);
      expect(l.z0).toBeGreaterThanOrEqual(c.z - 1.5 - 1e-6); expect(l.z1).toBeLessThanOrEqual(c.z + 1.5 + 1e-6);
      const atras = c.z + 1.5 - l.z1;
      expect(atras).toBeLessThanOrEqual(0.3 + 1e-6);
      recuos.set(ck(c.x, c.z), Math.round(atras * 100) / 100);
      for (const [dx, dz] of [[3, 0], [0, 3]] as const) {
        const v = casas.find((o) => Math.abs(o.x - c.x - dx) < 1e-6 && Math.abs(o.z - c.z - dz) < 1e-6);
        if (v === undefined) continue;
        expect(v.assento!.escala).toBeCloseTo(c.assento!.escala, 9);
        expect(dx > 0 ? lados(v).x0 - l.x1 : lados(v).z0 - l.z1, `fresta em ${ck(c.x, c.z)}`).toBeCloseTo(0, 6);
      }
    }
    // a frente da quadra e a das casas que dao para a rua do sul; duas quadras lado a lado nunca ficam na mesma linha
    const frentes = casas.filter((c) => !casas.some((o) => o.x === c.x && Math.abs(o.z - c.z - 3) < 1e-6));
    expect(new Set(frentes.map((c) => recuos.get(ck(c.x, c.z)))).size).toBeGreaterThanOrEqual(3);
    let pares = 0;
    for (const c of frentes) for (const v of frentes) if (v.z === c.z && Math.abs(v.x - c.x - 5) < 1e-6) { pares += 1; expect(recuos.get(ck(v.x, v.z)), ck(c.x, c.z)).not.toBe(recuos.get(ck(c.x, c.z))); }
    expect(pares).toBeGreaterThan(20);
    expect(deFase(CAPITAL).pecas).toEqual(p.pecas);
  });

  it('o validador recusa alicerce em cima de rocha e rua fora do mapa', () => {
    const brutas = Object.fromEntries(Object.keys(paisagem.fases).map((id) => [id, JSON.parse(readFileSync(`data/campanha/${id}.json`, 'utf8')) as Record<string, unknown>]));
    const conferir = (mudar: (p: typeof paisagem) => void): string[] => { const p = structuredClone(paisagem); mudar(p); return validarPaisagemDaCampanha(rawGameData as unknown as Record<string, unknown>, brutas, p); };
    expect(conferir(() => undefined)).toEqual([]);
    expect(conferir((p) => { p.fases[FORTE].alicerces[0]!.ate = [99 + K, 55 + K]; })).toEqual([expect.stringContaining('alicerce')]);
    expect(conferir((p) => { p.fases[CAPITAL].ruas[0]![0] = [4000, 3]; })).toEqual([expect.stringContaining('rua 0')]);
    expect(gameData).toBeDefined();
  });
});
