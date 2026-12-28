// A capital e a feira parecem lugar de gente: casa que assenta no chao, rua com casas diferentes e objeto na calcada, feira com carga e
// bicho. Nada disso muda uma celula do jogo.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import paisagem from '../../data/paisagem-da-campanha.json';
import { gameData, rawGameData } from '../../src/sim/data';
import { criarFase, dadosDaFase, faseDaCampanha } from '../../src/sim/fase';
import { hashDoEstado } from '../../src/sim/hash-do-estado';
import { ehTransponivel, tipoDoTile } from '../../src/sim/mapa';
import { buscarCaminho } from '../../src/sim/pathfinding';
import { criarPaisagem, PECAS } from '../../src/three/sertao/mundo/paisagem';
import type { PecaDaPaisagem } from '../../src/three/sertao/mundo/paisagem';
import { validarPaisagemDaCampanha } from '../../tools/data-rules.js';

const K = Number(process.env['CANGACO_TRANSLADO_K'] ?? 0);
const CAPITAL = 'fase-09-joao-pessoa';
const FEIRA = 'fase-05-campina-grande';
const CASAS = ['porta-e-janela', 'platibanda', 'sobrado', 'sobrado-de-mirante', 'meia-morada', 'platibanda-reta', 'capela'];
const DA_FEIRA = ['carroca', 'jumento', 'cabras-de-feira', 'capoeira-de-galinha', 'balaios'];
const deFase = (id: string) => { const d = dadosDaFase(id); return criarPaisagem(id, (x, z) => tipoDoTile(x, z, d) === 'rocha'); };
const sha = (s: string): string => createHash('sha256').update(s).digest('hex').slice(0, 16);

/** O retangulo do pe de uma peca no mapa, girado com ela. */
function pe(s: PecaDaPaisagem): { x0: number; x1: number; z0: number; z1: number } {
  const [a, b] = PECAS[s.peca]!.pe!;
  const c = Math.abs(Math.cos(s.giro)); const n = Math.abs(Math.sin(s.giro));
  const mx = a * c + b * n; const mz = a * n + b * c;
  return { x0: s.x - mx, x1: s.x + mx, z0: s.z - mz, z1: s.z + mz };
}

/** O que se anda e por onde se vai, numa fase, contado a partir do canto do mapa original. */
function chaoEPasso(id: string, pares: readonly (readonly [number, number, number, number])[]): { chao: string; passos: string } {
  const d = dadosDaFase(id); const estado = criarFase(id, d);
  let chao = '';
  for (let z = K; z < d.mapa.altura; z += 1) for (let x = K; x < d.mapa.largura; x += 1) chao += `${tipoDoTile(x, z, d) ?? '-'}${ehTransponivel(x, z, d) ? '1' : '0'}`;
  const passos = pares.map(([ax, az, bx, bz]) => buscarCaminho(estado, { gx: ax + K, gy: az + K }, [{ gx: bx + K, gy: bz + K }], 'livre', d)?.tiles.map((t) => `${String(t.gx - K)},${String(t.gy - K)}`).join(' ') ?? 'sem caminho');
  expect(passos).not.toContain('sem caminho');
  return { chao: sha(chao), passos: sha(passos.join('|')) };
}

describe('K-ARTE-LUGAR-HABITADO', () => {
  it('o mapa, o que se anda e os caminhos sao os de antes da obra', () => {
    // tirados do commit 7acfa70b, antes de qualquer peca deste item
    expect(chaoEPasso(CAPITAL, [[36, 64, 69, 90], [61, 34, 117, 96], [20, 60, 88, 26]])).toEqual({ chao: '4ea3a9e800328593', passos: '443451919a8ae07c' });
    expect(chaoEPasso(FEIRA, [[34, 64, 90, 65], [64, 40, 64, 90], [58, 60, 70, 69]])).toEqual({ chao: '69897925c62108f7', passos: '4896f0d43e148225' });
  }, 60_000);

  it('toda peca que toca o chao tem sombra de contato do tamanho do pe dela', async () => {
    const { acervoDoDisco } = await import('./apoio');
    const { cenario } = acervoDoDisco();
    // o que boia nao toca o chao; a saca fica no tabuado do trapiche; a folha do portao gira; o cordao e um fio
    const semPe = new Set(['trapiche', 'barcaca', 'saca', 'folha-do-portao', 'cordao']);
    for (const [nome, p] of Object.entries(PECAS)) {
      if (semPe.has(nome)) { expect(p.pe, nome).toBeUndefined(); continue; }
      const g = cenario.get(nome)!.niveis[0]!.getAttribute('position');
      let mx = 0; let mz = 0;
      for (let i = 0; i < g.count; i += 1) if (g.getY(i) < 0.12) { mx = Math.max(mx, Math.abs(g.getX(i))); mz = Math.max(mz, Math.abs(g.getZ(i))); }
      expect(p.pe, nome).toBeDefined();
      expect(Math.abs(p.pe![0] - mx), `${nome}: largura do pe ${mx.toFixed(2)}`).toBeLessThan(0.12);
      expect(Math.abs(p.pe![1] - mz), `${nome}: fundo do pe ${mz.toFixed(2)}`).toBeLessThan(0.16);
    }
  });

  it('a mancha acompanha so a peca que esta na tela e que o lado local conhece', async () => {
    const { abrirTela } = await import('./apoio');
    const { criarCenario } = await import('../../src/three/sertao/mundo/cenario');
    const manchas: number[][] = [];
    const familia = { indice: () => 0, usar: () => undefined, nivelDe: () => 0, limpar: () => undefined, por: () => undefined };
    const p = deFase(CAPITAL);
    const chao = { limpar: () => { manchas.length = 0; }, por: (...n: number[]) => { manchas.push(n); }, enviar: () => undefined };
    const plano = { em: () => 0, nivelDaAgua: new Float32Array(0), nx: 1 };
    const c = criarCenario(familia as never, { cenario: new Map() } as never, plano as never, p, null, chao);
    const estado = criarFase(CAPITAL, dadosDaFase(CAPITAL));
    const visao = (sei: boolean) => ({ conheco: () => sei, vejo: () => sei, geracao: sei ? 1 : 2, estradas: {}, recursos: new Map() });
    const vista = { x: 78 + K, z: 70 + K, pxPorCelula: 44, inclinacao: 52, largura: 1920, altura: 1080 };
    c.sincronizar(estado, visao(true) as never, []); c.desenhar(vista as never, 16, 0);
    expect(manchas.length).toBeGreaterThan(10);
    expect(manchas.length).toBeLessThan(p.pecas.length / 2);
    expect(manchas.length).toBeLessThanOrEqual(c.desenhadas);
    c.sincronizar(estado, visao(false) as never, []); c.desenhar(vista as never, 16, 0);
    expect(manchas).toEqual([]);
    expect(abrirTela).toBeDefined();
  }, 60_000);

  it('a rua da capital varia de casa para casa, sempre do mesmo jeito', () => {
    const p = deFase(CAPITAL);
    expect(p.pecas).toEqual(deFase(CAPITAL).pecas);
    const casas = p.pecas.filter((s) => CASAS.includes(s.peca));
    const quantas = new Map<string, number>();
    for (const c of casas) quantas.set(c.peca, (quantas.get(c.peca) ?? 0) + 1);
    for (const nome of CASAS.filter((n) => n !== 'capela')) expect(quantas.get(nome) ?? 0, nome).toBeGreaterThan(8);
    expect(quantas.get('capela') ?? 0).toBeGreaterThanOrEqual(1); expect(quantas.get('capela') ?? 0).toBeLessThanOrEqual(4);
    // vizinha de parede nunca repete o modelo, e a altura do telhado muda de uma para outra
    const em = new Map(casas.map((c) => [`${String(c.x)},${String(c.z)}`, c]));
    for (const c of casas) for (const [dx, dz] of [[3, 0], [0, 3]] as const) {
      const v = em.get(`${String(c.x + dx)},${String(c.z + dz)}`);
      if (v !== undefined) expect(v.peca, `vizinha de ${String(c.x)},${String(c.z)}`).not.toBe(c.peca);
    }
    expect(new Set(CASAS.map((n) => PECAS[n]!.alto)).size).toBeGreaterThanOrEqual(5);
  });

  it('o objeto de rua fica dentro do lote da casa dele, na frente, sem tapar porta', () => {
    const p = deFase(CAPITAL); const d = dadosDaFase(CAPITAL);
    const casas = p.pecas.filter((s) => CASAS.includes(s.peca));
    const objetos = p.pecas.filter((s) => PECAS[s.peca]!.calcada === true);
    expect(objetos.length).toBeGreaterThan(50);
    expect(new Set(objetos.map((o) => o.peca)).size).toBeGreaterThanOrEqual(4);
    for (const o of objetos) {
      const r = pe(o); const casa = casas.find((c) => Math.abs(o.x - c.x) <= 1.5 && Math.abs(o.z - c.z) <= 1.5)!;
      expect(casa, `${o.peca} em ${String(o.x)},${String(o.z)}`).toBeDefined();
      expect(r.x0).toBeGreaterThanOrEqual(casa.x - 1.5 - 1e-6); expect(r.x1).toBeLessThanOrEqual(casa.x + 1.5 + 1e-6);
      expect(r.z1).toBeLessThanOrEqual(casa.z + 1.5 + 1e-6); expect(r.z0).toBeGreaterThan(casa.z + 1.2);
      for (const [x, z] of o.celulas) expect(ehTransponivel(x, z, d)).toBe(false);
      // a rua em frente e de andar: quem poe banco na calcada poe para a rua, e nao para o fundo da outra casa
      expect(ehTransponivel(Math.floor(casa.x), Math.floor(casa.z + 2), d)).toBe(true);
    }
  });

  it('a feira tem carga, bicho e carroca, fora do caminho e da porta, e ninguem que o jogo nao conheca', () => {
    const p = deFase(FEIRA); const d = dadosDaFase(FEIRA);
    const loja = faseDaCampanha(FEIRA, d).lados.flatMap((l) => l.predios).find((c) => c.id === 'marketplace')!;
    const perto = p.pecas.filter((s) => DA_FEIRA.includes(s.peca) && Math.hypot(s.x - loja.gx - 2, s.z - loja.gy - 1.5) < 10);
    for (const nome of DA_FEIRA) expect(perto.filter((s) => s.peca === nome).length, nome).toBeGreaterThanOrEqual(2);
    const ocupadas = new Set<string>();
    for (const lado of faseDaCampanha(FEIRA, d).lados) for (const casa of lado.predios) {
      const [w = 0, h = 0] = d.predios.find((x) => x.id === casa.id)!.tamanho;
      for (let x = casa.gx; x < casa.gx + w; x += 1) for (let z = casa.gy; z <= casa.gy + h; z += 1) ocupadas.add(`${String(x)},${String(z)}`);
    }
    for (const s of perto) {
      for (const [x, z] of s.celulas) expect(ocupadas.has(`${String(x)},${String(z)}`), s.peca).toBe(false);
      const longe = Math.min(...p.trilhas.flatMap((t) => t.slice(1).map(([bx, bz], i) => {
        const [ax, az] = t[i]!; const k = Math.max(0, Math.min(1, ((s.x - ax) * (bx - ax) + (s.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
        return Math.hypot(ax + (bx - ax) * k - s.x, az + (bz - az) * k - s.z);
      })));
      expect(longe, `${s.peca} em ${String(s.x)},${String(s.z)} no caminho`).toBeGreaterThan(1.1);
    }
    const { civis, militares, mercenarios } = gameData.unidades;
    const deGente = new Set([...civis.tipos, ...militares.tipos, ...mercenarios.tipos].map((u) => u.id));
    for (const nome of Object.keys(PECAS)) expect(deGente.has(nome), nome).toBe(false);
  });

  it('o chao da cidade e da feira e batido, e o validador recusa peca alta onde se anda', async () => {
    const { criarSolo } = await import('../../src/three/sertao/mundo/solo');
    const solo = criarSolo(32, 32);
    solo.trilhas([], [{ x0: 10, z0: 10, x1: 13, z1: 13 }]);
    expect(solo.ocupado(11.5, 11.5)).toBeGreaterThan(0.5);
    expect(solo.ocupado(11.5, 13.4)).toBeGreaterThan(0.3);
    expect(solo.ocupado(11.5, 20)).toBe(0);
    expect(deFase(CAPITAL).batidos.length).toBeGreaterThan(100);
    expect(deFase(FEIRA).batidos.length).toBeGreaterThanOrEqual(1);
    const brutas = Object.fromEntries(Object.keys(paisagem.fases).map((id) => [id, JSON.parse(readFileSync(`data/campanha/${id}.json`, 'utf8')) as Record<string, unknown>]));
    const p = structuredClone(paisagem) as unknown as { pecas: Record<string, { alto: number }> };
    p.pecas['carroca']!.alto = 1.4;
    expect(validarPaisagemDaCampanha(rawGameData as unknown as Record<string, unknown>, brutas, p)).toEqual([expect.stringContaining('carroca')]);
  });

  it('desenhar a cidade nao muda a partida', async () => {
    const d = dadosDaFase(CAPITAL); const estado = criarFase(CAPITAL, d); const antes = hashDoEstado(estado);
    deFase(CAPITAL);
    expect(hashDoEstado(estado)).toBe(antes);
  });
});
