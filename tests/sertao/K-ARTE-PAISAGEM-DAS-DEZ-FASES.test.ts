// Cada fase num lugar que se reconhece, sem que a paisagem minta sobre onde se anda nem conte o que o lado local nao viu.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import paisagem from '../../data/paisagem-da-campanha.json';
import { gameData, rawGameData } from '../../src/sim/data';
import type { GameData } from '../../src/sim/data/types';
import { dadosDaFase, faseDaCampanha } from '../../src/sim/fase';
import { hashDoEstado } from '../../src/sim/hash-do-estado';
import { ehTransponivel, tipoDoTile } from '../../src/sim/mapa';
import { terrenoDeRender } from '../../src/render/mapa';
import { criarAlturas, POR_CELULA, RECUO_DA_AGUA } from '../../src/three/sertao/mundo/alturas';
import type { Alturas } from '../../src/three/sertao/mundo/alturas';
import { criarPaisagem, PECAS } from '../../src/three/sertao/mundo/paisagem';
import type { Paisagem } from '../../src/three/sertao/mundo/paisagem';
import { penhaDaCelula, PENHAS, SOMBRA_DA_VISTA } from '../../src/three/sertao/mundo/penhas';
import type { Penha } from '../../src/three/sertao/mundo/penhas';
import { projetar } from '../../src/three/sertao/visao/camera';
import { ateOPassoNaPagina } from '../../tools/sertao/espera.mjs';
import { validarPaisagemDaCampanha } from '../../tools/data-rules.js';

const fases = readdirSync('data/campanha').filter((f) => /^fase-\d\d-.*\.json$/.test(f)).map((f) => f.replace('.json', ''));
const brutas = Object.fromEntries(fases.map((id) => [id, JSON.parse(readFileSync(`data/campanha/${id}.json`, 'utf8')) as Record<string, unknown>]));
const dados = new Map<string, GameData>(fases.map((id) => [id, dadosDaFase(id)]));
const deFase = (id: string): Paisagem => { const d = dados.get(id)!; return criarPaisagem(id, (x, z) => tipoDoTile(x, z, d) === 'rocha'); };
const chave = (c: readonly [number, number]): string => `${String(c[0])},${String(c[1])}`;
/** Zero no mundo comum; na passada deslocada, quanto o mapa da fase andou. */
const K = Number(process.env['CANGACO_TRANSLADO_K'] ?? 0);
const tipos: readonly string[] = terrenoDeRender.tipos;
/** O chao desenhado de uma fase, sem abrir o mundo dela. */
function chaoDe(id: string): Alturas {
  const d = dados.get(id)!; const { largura, altura } = d.mapa;
  const codigos = new Uint8Array(largura * altura);
  for (let z = 0; z < altura; z += 1) for (let x = 0; x < largura; x += 1) codigos[z * largura + x] = tipos.indexOf(tipoDoTile(x, z, d) ?? 'terra');
  return criarAlturas(id, codigos, largura, altura, (t) => tipos.indexOf(t));
}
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
    expect(conferir((p) => { p.fases['fase-07-itabaiana'].trilhas[0]![0]![0] = 4000; })).toEqual([expect.stringContaining('trilha 0')]);
    expect(conferir((p) => { p.fases[JOAO_PESSOA].umbrais[0] = [60 + K, 64 + K]; })).toEqual([expect.stringContaining('fora da rocha')]);
    expect(conferir((p) => { p.fases[JOAO_PESSOA].portao = false; })).toEqual([expect.stringContaining('portao')]);
    expect(conferir((p) => { p.fases['fase-06-areia'].vico = 1.4; })).toEqual([expect.stringContaining('vico')]);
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
    // o objeto de calcada acompanha a casa e fica no lote dela: quem o confere e K-ARTE-LUGAR-HABITADO
    for (const s of p.pecas) if (!s.rasteira && PECAS[s.peca]!.calcada !== true) for (const c of s.celulas) vezes.set(chave(c), (vezes.get(chave(c)) ?? 0) + 1);
    const nuas: string[] = [];
    for (let z = 30 + K; z <= 100 + K; z += 1) for (let x = 56 + K; x <= 120 + K; x += 1) if (tipoDoTile(x, z, d) === 'rocha' && !vezes.has(chave([x, z]))) nuas.push(chave([x, z]));
    expect(nuas).toEqual([]);
    expect([...vezes].filter(([, n]) => n > 1)).toEqual([]);
    const quantas = (nome: string): number => p.pecas.filter((s) => s.peca === nome).length;
    const casas = ['sobrado', 'porta-e-janela', 'platibanda', 'sobrado-de-mirante', 'meia-morada', 'platibanda-reta', 'capela'];
    expect(casas.reduce((n, casa) => n + quantas(casa), 0)).toBeGreaterThan(100);
    for (const casa of ['sobrado', 'porta-e-janela', 'platibanda']) expect(quantas(casa), casa).toBeGreaterThan(10);
    expect(quantas('quina')).toBe(4);
  });

  it('Cabedelo: o forte murado se alcanca a pe pelo oeste e pelo sul', async () => {
    const { estado } = await abrirFase(CABEDELO);
    const { buscarCaminho } = await import('../../src/sim/pathfinding');
    const d = (await import('../../src/sim/data')).gameData;
    const muro = new Set(deFase(CABEDELO).pecas.filter((s) => !s.rasteira).flatMap((s) => s.celulas.map(chave)));
    expect(muro.size).toBeGreaterThan(20);
    for (const [de, boca] of [[{ gx: 80 + K, gy: 51 + K }, (gx: number, gy: number) => gx <= 100 + K && gy >= 48 + K && gy <= 53 + K], [{ gx: 104 + K, gy: 72 + K }, (gx: number, gy: number) => gx >= 104 + K && gy >= 58 + K && gy <= 60 + K]] as const) {
      const caminho = buscarCaminho(estado, de, [{ gx: 105 + K, gy: 54 + K }], 'livre', d);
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

  it('o que boia se apoia no espelho da agua, e o alto do muro corre numa linha so por pano', async () => {
    const { pousos } = await import('../../src/three/sertao/mundo/cenario');
    const mar = chaoDe(CABEDELO); const p = deFase(CABEDELO); const pouso = pousos(p.pecas, mar);
    for (const nome of ['trapiche', 'barcaca']) {
      const s = p.pecas.find((q) => q.peca === nome)!;
      const espelho = mar.nivelDaAgua[Math.round(s.z * POR_CELULA) * mar.nx + Math.round(s.x * POR_CELULA)]! - RECUO_DA_AGUA;
      expect(espelho, nome).toBeGreaterThan(mar.em(s.x, s.z));
      expect(pouso.get(s), nome).toBeCloseTo(espelho, 5);
    }
    for (const id of [JOAO_PESSOA, CABEDELO]) {
      const chao = chaoDe(id); const q = deFase(id); const alto = pousos(q.pecas, chao);
      const panos = new Map<number, number[]>();
      for (const s of q.pecas) if (s.pano >= 0) {
        // o pe do muro desce 1,1 celula: nenhum pedaco do chao do pano fica sem parede
        for (const [x, z] of s.celulas) { const falta = alto.get(s)! - chao.em(x + 0.5, z + 0.5); expect(falta).toBeGreaterThanOrEqual(0); expect(falta).toBeLessThan(1); }
        panos.set(s.pano, [...(panos.get(s.pano) ?? []), alto.get(s)!]);
      }
      expect(panos.size, id).toBeGreaterThan(2);
      for (const alturasDoPano of panos.values()) { expect(new Set(alturasDoPano).size).toBe(1); expect(alturasDoPano.length).toBeLessThanOrEqual(4); }
    }
  });

  it.each(fases)('%s: a penha so nasce na serra sem veio e nao cobre celula de andar', (id) => {
    const d = dados.get(id)!; const { largura, altura } = d.mapa; const chao = chaoDe(id);
    const veios = new Set(Object.values(d.mapa.recursos).flatMap((l) => (l ?? []).map((c) => chave([c[0], c[1]]))));
    const tipo = (x: number, z: number): string => (x < 0 || z < 0 || x >= largura || z >= altura ? 'montanha' : tipoDoTile(x, z, d) ?? 'terra');
    const penhas: Penha[] = []; let serra = 0;
    for (let z = 0; z < altura; z += 1) for (let x = 0; x < largura; x += 1) {
      if (tipo(x, z) === 'montanha') serra += 1;
      const p = penhaDaCelula(x, z, { serra: (a, b) => tipo(a, b) === 'montanha', protegida: (a, b) => !['montanha', 'rocha'].includes(tipo(a, b)) || veios.has(chave([a, b])), em: chao.em });
      if (p === null) continue;
      expect(tipo(x, z)).toBe('montanha'); expect(veios.has(chave([x, z]))).toBe(false);
      penhas.push(p);
    }
    if (serra === 0) { expect(penhas).toEqual([]); return; }
    // a serra tem pedra em pe de verdade, e nao uma aqui e outra ali
    expect(penhas.length / serra).toBeGreaterThan(0.15);
    const vista = { x: largura / 2, z: altura / 2, pxPorCelula: 44, inclinacao: 52, largura: 1920, altura: 1080 };
    const cobertas: string[] = [];
    for (const p of penhas) {
      const { raio, alcance } = PENHAS[p.modelo]!;
      const topo = projetar(vista, p.x, chao.em(p.x, p.z) + (alcance * p.escala) / SOMBRA_DA_VISTA, p.z).y;
      for (let cz = Math.floor(p.z) - 9; cz < Math.floor(p.z); cz += 1) for (let cx = Math.floor(p.x - raio * p.escala); cx <= Math.floor(p.x + raio * p.escala); cx += 1) {
        if (cx < 0 || cz < 0 || cx >= largura || !ehTransponivel(cx, cz, d)) continue;
        if (projetar(vista, cx + 0.5, chao.em(cx + 0.5, cz + 0.92), cz + 0.92).y > topo + 0.5) cobertas.push(`${p.modelo} em ${chave([Math.floor(p.x), Math.floor(p.z)])} cobre ${chave([cx, cz])}`);
      }
    }
    expect(cobertas).toEqual([]);
  });

  it('o modelo da penha cabe na medida que a regra usa, nos tres niveis', async () => {
    const { acervoDoDisco } = await import('./apoio');
    for (const [nome, { raio, alcance }] of Object.entries(PENHAS)) for (const g of acervoDoDisco().plantas.get(nome)!.niveis) {
      const p = g.getAttribute('position'); let longe = 0; let topo = 0;
      for (let i = 0; i < p.count; i += 1) { const r = Math.hypot(p.getX(i), p.getZ(i)); longe = Math.max(longe, r); topo = Math.max(topo, r + SOMBRA_DA_VISTA * (p.getY(i) - 0.10)); }
      expect(longe, nome).toBeLessThanOrEqual(raio * 1.12);
      expect(topo, nome).toBeLessThanOrEqual(alcance);
    }
  });

  it('o brejo de Areia fica verde na estiagem, e a caatinga nao', async () => {
    expect(fases.filter((id) => deFase(id).vico >= 0.9)).toEqual(['fase-06-areia']);
    for (const id of ['fase-01-pianco', 'fase-02-patos', 'fase-03-soledade', 'fase-04-boqueirao', 'fase-05-campina-grande', 'fase-07-itabaiana']) expect(deFase(id).vico, id).toBe(0);
    const verdeNaSeca = async (id: string): Promise<number> => { const t = await abrirFase(id); const tela = t.abrirTela(0, 64, 64); tela.passo(t.estado); tela.mundo.fixarClima(0); tela.quadro(); return tela.mundo.ambiente.uVerde.value; };
    expect(await verdeNaSeca('fase-06-areia')).toBeGreaterThan(0.6);
    expect(await verdeNaSeca('fase-01-pianco')).toBeLessThan(0.2);
  }, 180_000);

  it('peca miuda usa o detalhe da celula: no zoom inicial a saca e saca e o muro tem parapeito', async () => {
    const { nivelDaPeca } = await import('../../src/three/sertao/mundo/cenario');
    const { acervoDoDisco } = await import('./apoio');
    for (const nome of ['saca', 'esteira-de-louca', 'esteira-de-fruta', 'cordao', 'muro', 'muro-gasto', 'muro-gigante', 'muro-fino']) expect([80, 44, 22].map((px) => nivelDaPeca(nome, px, 0)), nome).toEqual([0, 1, 2]);
    expect([80, 44, 22].map((px) => nivelDaPeca('sobrado', px, 0))).toEqual([0, 1, 2]);
    const { cenario } = acervoDoDisco();
    // tres caixas dariam 36 triangulos
    expect(cenario.get('saca')!.niveis[1]!.index!.count / 3).toBeGreaterThan(48);
    for (const nome of ['muro', 'muro-gasto', 'muro-gigante', 'muro-fino', 'quina']) cenario.get(nome)!.niveis.forEach((g, n) => {
      const p = g.getAttribute('position'); let beira = -1; const dentro: number[] = []; const fundo = nome === 'muro-fino' ? 0.4 : 0.8;
      const x0 = nome === 'quina' ? 0.7 : 0.4;
      for (let i = 0; i < p.count; i += 1) {
        if (Math.abs(p.getX(i)) < x0) continue;
        if (Math.abs(p.getZ(i)) > fundo) beira = Math.max(beira, p.getY(i)); else dentro.push(p.getY(i));
      }
      // o passeio e o ponto de dentro mais alto que fica ABAIXO do parapeito: um topo macico, sem degrau, reprova
      const passeio = Math.max(-1, ...dentro.filter((y) => y < beira - 0.1));
      expect(beira - 0.1, `${nome}, nivel ${String(n)}`).toBeGreaterThan(0.9);
      expect(passeio, `${nome}, nivel ${String(n)}`).toBeGreaterThan(0.8);
    });
  }, 60_000);

  it('o roteiro das fotos reprova quando a partida acaba antes da hora, em vez de esperar para sempre', async () => {
    let tick = 0; let fim: number | null = null;
    const partida = (): { fim: string; tick: number } | undefined => (fim !== null && tick >= fim ? { fim: 'derrota', tick } : undefined);
    vi.stubGlobal('window', {
      __sertao: { estado: () => ({ tick, partida: partida() }), laco: { avancar: (n: number) => { for (let i = 0; i < n && partida() === undefined; i += 1) tick += 1; } } },
      requestAnimationFrame: (f: () => void) => { queueMicrotask(f); },
    });
    try {
      await ateOPassoNaPagina(130);
      expect(tick).toBe(130);
      fim = 150;
      await expect(ateOPassoNaPagina(900)).rejects.toThrow(/passo 150, antes do 900.*derrota/);
    } finally { vi.unstubAllGlobals(); }
  });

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
