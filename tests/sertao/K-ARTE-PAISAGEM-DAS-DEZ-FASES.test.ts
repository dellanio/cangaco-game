// Cada fase num lugar que se reconhece, sem que a paisagem minta sobre onde se anda nem conte o que o lado local nao viu.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import paisagem from '../../data/paisagem-da-campanha.json';
import { gameData, rawGameData } from '../../src/sim/data';
import type { GameData } from '../../src/sim/data/types';
import { dadosDaFase, faseDaCampanha } from '../../src/sim/fase';
import { hashDoEstado } from '../../src/sim/hash-do-estado';
import { ehTransponivel, tipoDoTile } from '../../src/sim/mapa';
import { criarPaisagem, PECAS } from '../../src/three/sertao/mundo/paisagem';
import type { Paisagem } from '../../src/three/sertao/mundo/paisagem';
import { validarPaisagemDaCampanha } from '../../tools/data-rules.js';

const fases = readdirSync('data/campanha').filter((f) => /^fase-\d\d-.*\.json$/.test(f)).map((f) => f.replace('.json', ''));
const brutas = Object.fromEntries(fases.map((id) => [id, JSON.parse(readFileSync(`data/campanha/${id}.json`, 'utf8')) as Record<string, unknown>]));
const dados = new Map<string, GameData>(fases.map((id) => [id, dadosDaFase(id)]));
const deFase = (id: string): Paisagem => { const d = dados.get(id)!; return criarPaisagem(id, (x, z) => tipoDoTile(x, z, d) === 'rocha'); };
const chave = (c: readonly [number, number]): string => `${String(c[0])},${String(c[1])}`;
const JOAO_PESSOA = 'fase-09-joao-pessoa';
const CABEDELO = 'fase-10-cabedelo';

/** O mundo desenhado de uma fase. O mapa troca uma vez por carga dos modulos, entao cada fase carrega os seus. */
async function abrirFase(id: string) {
  vi.resetModules();
  const sim = await import('../../src/sim/data');
  const fase = await import('../../src/sim/fase');
  sim.usarDadosDaFase(id, fase.dadosDaFase(id));
  const apoio = await import('./apoio');
  return { ...apoio, estado: fase.criarFase(id, sim.gameData) };
}

describe('K-ARTE-PAISAGEM-DAS-DEZ-FASES', () => {
  it('o validador aceita o dado e recusa o que engana ou nao existe', () => {
    const conferir = (mudar: (p: typeof paisagem) => void): string[] => {
      const p = structuredClone(paisagem); mudar(p);
      return validarPaisagemDaCampanha(rawGameData as unknown as Record<string, unknown>, brutas, p);
    };
    expect(conferir(() => undefined)).toEqual([]);
    expect(conferir((p) => { (p.fases as Record<string, unknown>)['fase-11-recife'] = {}; })).toEqual([expect.stringContaining('fase-11-recife')]);
    expect(conferir((p) => { delete (p.fases as Record<string, unknown>)['fase-01-pianco']; })).toEqual([expect.stringContaining('fase-01-pianco')]);
    expect(conferir((p) => { p.fases['fase-02-patos'].plantas[0]!.especie = 'presente'; })).toEqual([expect.stringContaining('se corta')]);
    expect(conferir((p) => { p.fases['fase-02-patos'].plantas[0]!.vira = 'juazeiro'; })).toEqual([expect.stringContaining('arvore de corte')]);
    expect(conferir((p) => { p.fases['fase-05-campina-grande'].soltas[0]!.peca = 'castelo'; })).toEqual([expect.stringContaining('castelo')]);
    expect(conferir((p) => { p.fases['fase-05-campina-grande'].soltas[0]!.peca = 'sobrado'; })).toEqual([expect.stringContaining('onde se anda')]);
    expect(conferir((p) => { p.fases['fase-07-itabaiana'].trilhas[0]![0]![0] = 400; })).toEqual([expect.stringContaining('trilha 0')]);
    expect(conferir((p) => { p.fases[JOAO_PESSOA].umbrais[0] = [60, 64]; })).toEqual([expect.stringContaining('fora da rocha')]);
    expect(conferir((p) => { p.fases[JOAO_PESSOA].portao = false; })).toEqual([expect.stringContaining('portao')]);
  });

  it.each(fases)('%s: peca alta so onde nao se pisa, rasteira longe da porta, caminho por onde se anda', (id) => {
    const d = dados.get(id)!; const p = deFase(id);
    for (const s of [...p.pecas, ...p.sacas]) {
      expect(PECAS[s.peca], s.peca).toBeDefined();
      if (!s.rasteira) for (const [x, z] of s.celulas) expect(ehTransponivel(x, z, d), `${s.peca} em ${chave([x, z])}`).toBe(false);
    }
    const portas = new Set<string>();
    for (const lado of faseDaCampanha(id, d).lados) for (const casa of lado.predios) {
      const [w = 0, h = 0] = d.predios.find((x) => x.id === casa.id)!.tamanho;
      for (let x = casa.gx; x < casa.gx + w; x += 1) portas.add(chave([x, casa.gy + h]));
    }
    for (const s of p.pecas) if (s.rasteira) for (const c of s.celulas) expect(portas.has(chave(c)), `${s.peca} na porta ${chave(c)}`).toBe(false);
    p.trilhas.forEach((t, i) => {
      for (let k = 0; k + 1 < t.length; k += 1) {
        const [ax, az] = t[k]!; const [bx, bz] = t[k + 1]!;
        const passos = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(bz - az)) * 4) + 1;
        for (let n = 0; n <= passos; n += 1) {
          const x = Math.min(d.mapa.largura - 1, Math.floor(ax + ((bx - ax) * n) / passos)); const z = Math.min(d.mapa.altura - 1, Math.floor(az + ((bz - az) * n) / passos));
          expect(ehTransponivel(x, z, d), `trilha ${String(i)} em ${chave([x, z])}`).toBe(true);
        }
      }
    });
  });

  it('a mesma fase da sempre a mesma paisagem, e o jogo livre nao tem nenhuma', () => {
    expect(deFase(JOAO_PESSOA).pecas).toEqual(deFase(JOAO_PESSOA).pecas);
    const livre = criarPaisagem(gameData.mapa.id, (x, z) => tipoDoTile(x, z, gameData) === 'rocha');
    expect([livre.pecas.length, livre.trilhas.length, livre.sacas.length, livre.temPortao]).toEqual([0, 0, 0, false]);
    expect(livre.planta('umbuzeiro', 1)).toBe('umbuzeiro');
  });

  it('a arvore de corte e a mesma nas dez fases, e a planta do lugar muda onde o dado diz', () => {
    for (const id of fases) for (const especie of rawGameData.resources.tipos.tree.especies.cortaveis) expect(deFase(id).planta(especie, 1)).toBe(especie);
    expect(deFase('fase-02-patos').planta('umbuzeiro', 3)).toBe('carnauba');
    expect(deFase('fase-02-patos').planta('umbuzeiro', 20)).toBe('umbuzeiro');
    expect(deFase('fase-06-areia').planta('mandacaru', 40)).toBe('bananeira');
    expect(deFase(CABEDELO).planta('umbuzeiro', 40)).toBe('coqueiro');
  });

  it('a estrada de Itabaiana e a rota da fuga', () => {
    const rota = faseDaCampanha('fase-07-itabaiana', dados.get('fase-07-itabaiana')!).fuga!.rota;
    const estrada = deFase('fase-07-itabaiana').trilhas[0]!;
    for (const p of rota) {
      const perto = Math.min(...estrada.slice(1).map(([bx, bz], i) => {
        const [ax, az] = estrada[i]!; const t = Math.max(0, Math.min(1, ((p.gx - ax) * (bx - ax) + (p.gy - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
        return Math.hypot(ax + (bx - ax) * t - p.gx, az + (bz - az) * t - p.gy);
      }));
      expect(perto).toBeLessThanOrEqual(1);
    }
  });

  it('Joao Pessoa: toda rocha da cidade tem uma peca, e so uma', () => {
    const d = dados.get(JOAO_PESSOA)!; const p = deFase(JOAO_PESSOA);
    const vezes = new Map<string, number>();
    for (const s of p.pecas) if (!s.rasteira) for (const c of s.celulas) vezes.set(chave(c), (vezes.get(chave(c)) ?? 0) + 1);
    const nuas: string[] = [];
    for (let z = 30; z <= 100; z += 1) for (let x = 56; x <= 120; x += 1) if (tipoDoTile(x, z, d) === 'rocha' && !vezes.has(chave([x, z]))) nuas.push(chave([x, z]));
    expect(nuas).toEqual([]);
    expect([...vezes].filter(([, n]) => n > 1)).toEqual([]);
    const quantas = (nome: string): number => p.pecas.filter((s) => s.peca === nome).length;
    expect(quantas('sobrado') + quantas('porta-e-janela') + quantas('platibanda')).toBeGreaterThan(100);
    for (const casa of ['sobrado', 'porta-e-janela', 'platibanda']) expect(quantas(casa), casa).toBeGreaterThan(10);
    expect(quantas('quina')).toBe(4);
  });

  it('Cabedelo: o forte murado se alcanca a pe pelo oeste e pelo sul', async () => {
    const { estado } = await abrirFase(CABEDELO);
    const { buscarCaminho } = await import('../../src/sim/pathfinding');
    const d = (await import('../../src/sim/data')).gameData;
    const muro = new Set(deFase(CABEDELO).pecas.filter((s) => !s.rasteira).flatMap((s) => s.celulas.map(chave)));
    expect(muro.size).toBeGreaterThan(20);
    for (const [de, boca] of [[{ gx: 80, gy: 51 }, (gx: number, gy: number) => gx <= 100 && gy >= 48 && gy <= 53], [{ gx: 104, gy: 72 }, (gx: number, gy: number) => gx >= 104 && gy >= 58 && gy <= 60]] as const) {
      const caminho = buscarCaminho(estado, de, [{ gx: 105, gy: 54 }], 'livre', d);
      expect(caminho).not.toBeNull();
      expect(caminho!.tiles.some((t) => boca(t.gx, t.gy))).toBe(true);
    }
  }, 60_000);

  it('o portao fecha com a pedra da regra e abre sem ela, so quando o lado local ve', async () => {
    const { abrirTela, estado } = await abrirFase(JOAO_PESSOA);
    const { portaoDoMapa } = await import('../../src/three/sertao/mundo/cenario');
    const portao = portaoDoMapa()!;
    // a fase comeca com o portao trancado: um recurso cheio em cada celula dele
    const trancado = estado;
    expect([...portao.chaves].every((c) => c in trancado.recursos)).toBe(true);
    const aberto = { ...estado, recursos: Object.fromEntries(Object.entries(estado.recursos).filter(([c]) => !portao.chaves.has(c))) };
    const semNevoa = <T extends { descoberto?: unknown }>(s: T): T => { const { descoberto: _, ...resto } = s; return resto as T; };
    const t = abrirTela(0, portao.x, portao.z0);
    t.passo(semNevoa(trancado)); t.quadro();
    expect(t.mundo.cenario.portao).toBe(0);
    t.passo(semNevoa(aberto));
    for (let i = 0; i < 25; i += 1) t.quadro();
    expect(t.mundo.cenario.portao).toBe(1);
    // com nevoa, quem nao olha para o portao continua com a ultima vista
    const longe = abrirTela(0, portao.x, portao.z0);
    longe.passo(trancado); longe.quadro();
    longe.passo(aberto);
    for (let i = 0; i < 25; i += 1) longe.quadro();
    expect(longe.mundo.cenario.portao).toBe(0);
  }, 120_000);

  it('quem descobre o portao ja o acha no lugar, e quem o deixou de ver guarda a ultima vista', async () => {
    const { abrirTela, estado } = await abrirFase(JOAO_PESSOA);
    const { portaoDoMapa } = await import('../../src/three/sertao/mundo/cenario');
    const portao = portaoDoMapa()!;
    const [gx, gy] = portao.celulas[0]!;
    const semPedra = (s: typeof estado): typeof estado => ({ ...s, recursos: Object.fromEntries(Object.entries(s.recursos).filter(([c]) => !portao.chaves.has(c))) });
    const homem = estado.unidades.porId[estado.unidades.ordem.find((id) => estado.unidades.porId[id]!.lado === 0)!]!;
    const largura = (await import('../../src/sim/data')).gameData.mapa.largura;
    /** Um homem na boca do portao, e a nevoa aberta em volta dele. */
    const naBoca = (s: typeof estado): typeof estado => {
      const bits = [...(s.descoberto?.['0'] ?? [])];
      for (let z = gy - 4; z <= gy + 6; z += 1) for (let x = gx - 6; x <= gx + 4; x += 1) { const i = z * largura + x; bits[i >>> 5] = ((bits[i >>> 5] ?? 0) | (1 << (i & 31))) >>> 0; }
      return { ...s, descoberto: { ...s.descoberto, 0: bits }, unidades: { ...s.unidades, porId: { ...s.unidades.porId, [homem.id]: { ...homem, gx: gx - 2, gy } } } };
    };
    const t = abrirTela(0, portao.x, portao.z0);
    t.passo(estado); t.quadro();
    expect(t.mundo.cenario.portao).toBe(0);
    // chega com o portao aberto: a folha ja esta aberta no primeiro quadro
    t.passo(naBoca(semPedra(estado))); t.quadro();
    expect(t.mundo.cenario.portao).toBe(1);
    // o homem vai embora e a regra fecha: para este lado, continua como ele viu
    const foi = { ...naBoca(estado), unidades: estado.unidades };
    t.passo(foi);
    for (let i = 0; i < 25; i += 1) t.quadro();
    expect(t.mundo.cenario.portao).toBe(1);
    // e quando volta, a folha gira ate fechar
    t.passo(naBoca(estado));
    for (let i = 0; i < 25; i += 1) t.quadro();
    expect(t.mundo.cenario.portao).toBe(0);
  }, 120_000);

  it('so entra no lote a peca de lugar descoberto e dentro da janela, sem chamada a mais e sem mexer no estado', async () => {
    const { abrirTela, estado } = await abrirFase(JOAO_PESSOA);
    const antes = hashDoEstado(estado);
    const cidade = abrirTela(0, 88, 60);
    cidade.passo(estado); cidade.quadro();
    expect(cidade.mundo.cenario.desenhadas).toBe(0);
    const { descoberto: _, ...aberto } = estado;
    const vista = abrirTela(0, 88, 60);
    vista.passo(aberto as typeof estado); vista.quadro();
    const naJanela = vista.mundo.cenario.desenhadas;
    expect(naJanela).toBeGreaterThan(20);
    expect(naJanela).toBeLessThan(vista.mundo.cenario.pecas);
    const malhas = (t: typeof vista): number => { let n = 0; t.cena.traverse((o) => { if ('isMesh' in o) n += 1; }); return n; };
    expect(malhas(vista)).toBe(malhas(cidade));
    expect(hashDoEstado(estado)).toBe(antes);
  }, 120_000);

  it('as sacas de Cabedelo diminuem com o prazo do embarque, e nunca voltam', async () => {
    const { estado } = await abrirFase(CABEDELO);
    const { sacasNoTrapiche } = await import('../../src/three/sertao/mundo/cenario');
    const prazo = faseDaCampanha(CABEDELO, dados.get(CABEDELO)!).objetivos.derrota.find((o) => o.tipo === 'prazo')!.ticks!;
    const em = (parte: number): number => sacasNoTrapiche({ ...estado, tick: Math.round(prazo * parte) }, 14);
    expect([em(0), em(0.5), em(1), em(2)]).toEqual([14, 7, 0, 0]);
    let antes = 14;
    for (let k = 0; k <= 40; k += 1) { const agora = em(k / 40); expect(agora).toBeLessThanOrEqual(antes); antes = agora; }
  }, 60_000);

  it('o canavial de Santa Rita abre com o restolho; semeado, o restolho some; a roca nova do jogador e terra nua', async () => {
    const { abrirTela, estado } = await abrirFase('fase-08-santa-rita');
    const { descoberto: _, ...aberto } = estado;
    const roca = dados.get('fase-08-santa-rita')!.mapa.recursos['grapes']!;
    // o pedaco de canavial mais cheio, para a janela cair em cima dele
    const perto = (c: readonly [number, number]): number => roca.filter(([x, z]) => Math.abs(x - c[0]) < 6 && Math.abs(z - c[1]) < 5).length;
    const meio = roca.reduce((a, b) => (perto(b) > perto(a) ? b : a));
    const contar = (e: typeof estado): Readonly<Record<string, number>> => { const t = abrirTela(0, meio[0], meio[1]); t.passo(e); t.quadro(); return t.mundo.vegetacao.aVista(); };
    const aberta = contar(aberto as typeof estado);
    expect(aberta['cana-restolho']).toBeGreaterThanOrEqual(perto(meio));
    // semeada: nada em pe ainda, e o restolho sumiu; arada pelo jogador fora do canavial: terra nua
    const doMapa = new Set(roca.map((c) => chave([c[0], c[1]])));
    let fora: string | null = null;
    for (let x = meio[0] - 12; x < meio[0] + 12 && fora === null; x += 1) for (let z = meio[1] - 8; z < meio[1] + 8; z += 1) {
      const c = chave([x, z]);
      if (x > 0 && z > 0 && fora === null && !doMapa.has(c) && aberto.recursos[c] === undefined && tipoDoTile(x, z, dados.get('fase-08-santa-rita')!) === 'grama') fora = c;
    }
    if (fora === null) throw new Error('fixture: sem grama ao lado do canavial');
    const recursos = Object.fromEntries(Object.entries(aberto.recursos).map(([k, r]) => [k, r.tipo === 'grapes' ? { ...r, quantidade: 4, semeadoEm: aberto.tick } : r]));
    const semeada = contar({ ...aberto, recursos: { ...recursos, [fora]: { tipo: 'grapes', quantidade: 0 } } } as typeof estado);
    expect(Object.keys(semeada).filter((m) => m.startsWith('cana'))).toEqual([]);
  }, 180_000);

  it('rasteira some debaixo de rua, e o caminho batido volta quando a casa sai de cima', async () => {
    const { criarSolo, PONTOS } = await import('../../src/three/sertao/mundo/solo');
    const solo = criarSolo(32, 32);
    solo.trilhas([[[4, 10.5], [28, 10.5]]]);
    const batido = (x: number, z: number): number => (solo.textura.image.data as Uint8Array)[(Math.floor(z * PONTOS) * 32 * PONTOS + Math.floor(x * PONTOS)) * 4 + 2]!;
    const antes = batido(16.5, 10.5);
    expect(antes).toBeGreaterThan(100);
    expect(batido(16.5, 20)).toBe(0);
    solo.terreiros([{ x0: 15, z0: 9, x1: 18, z1: 12 }], []);
    expect(batido(16.5, 10.5)).toBeGreaterThan(antes);
    solo.terreiros([], []);
    expect(batido(16.5, 10.5)).toBe(antes);
  });
});
