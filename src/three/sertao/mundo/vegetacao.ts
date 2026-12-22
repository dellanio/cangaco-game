// O que nasce no chao: a caatinga, as lavouras, as pedreiras e os veios, do jeito que o lado local os viu por ultimo. O
// capim e as pedras soltas sao so enfeite, sorteados pela celula.
import type { Scene } from 'three';
import { gameData } from '../../../sim/data';
import { especieNoTile, secaNoTick } from '../../../sim/caatinga';
import { estadoDeCrescimento, estagioDaCultura } from '../../../render/crescimento';
import type { GameState, RecursoNoTile } from '../../../sim/state';
import type { Acervo } from '../acervo';
import type { Ambiente } from '../materia/ambiente';
import { LoteDePeca } from '../materia/lote-de-peca';
import { DEGRAUS, nivelDeDetalhe } from '../nucleo/detalhe';
import type { VisaoLocal } from '../ponte/visao-local';
import type { Vista } from '../visao/camera';
import { retanguloVisto } from '../visao/camera';
import type { Alturas } from './alturas';
import type { Contato } from './contato';
import type { Solo } from './solo';

const TETO: Readonly<Record<string, number>> = { capim: 9000, juazeiro: 3000, 'milho-broto': 600, 'milho-verde': 600, 'milho-maduro': 600, 'cana-broto': 600, 'cana-verde': 600, 'cana-madura': 600 };
const TETO_COMUM = 1200;
/** Altura tipica de cada planta em celulas: decide o nivel de detalhe. */
const ALTURA: Readonly<Record<string, number>> = { capim: 0.8, macambira: 0.6, 'xique-xique': 0.7, muda: 0.7, toco: 0.6 };
const ESPECIE: Readonly<Record<string, string>> = { presente: 'juazeiro' };
const CULTURA: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  corn: { semeado: '', muda: 'milho-broto', verde: 'milho-verde', pronto: 'milho-maduro' },
  grapes: { semeado: '', muda: 'cana-broto', verde: 'cana-verde', pronto: 'cana-madura' },
};
const PEDRA: Readonly<Record<string, string>> = { rock: 'lajedo', coal: 'carvao', iron_ore: 'ferro', gold_ore: 'ouro' };
/** Quanto a folha perde o verde na seca: o juazeiro quase nada, o umbuzeiro quase tudo. */
const SECA: Readonly<Record<string, number>> = { juazeiro: 0.22, umbuzeiro: 0.9, muda: 0.4, macambira: 0.3 };
const FATIA = 8;
/** Raio da mancha de contato de cada planta, em celulas. */
const CONTATO: Readonly<Record<string, number>> = { juazeiro: 0.72, umbuzeiro: 0.85, lajedo: 0.62, mandacaru: 0.4, facheiro: 0.4, 'arvore-seca': 0.4, toco: 0.26, muda: 0.2, 'xique-xique': 0.34, macambira: 0.3 };

/** Um numero fixo da celula, de 0 a 1: sempre a mesma planta no mesmo lugar. */
export function daCelula(gx: number, gz: number, sal: number): number {
  let h = Math.imul(gx + 1, 0x9e3779b1) ^ Math.imul(gz + 1, 0x85ebca6b) ^ Math.imul(sal + 1, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

interface Pe { modelo: string; gx: number; gz: number; escala: number }

export interface Vegetacao {
  /** As celulas de lavoura que o lado local conhece: o solo desenha as leiras nelas. */
  readonly rocado: ReadonlySet<string>;
  sincronizar(estado: GameState, visao: VisaoLocal): void;
  enquadrar(v: Vista): void;
  /** O chao mudou de altura ou de uso: reposiciona tudo. */
  refazer(): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarVegetacao(cena: Scene, a: Ambiente, acervo: Acervo, alturas: Alturas, solo: Solo, contato: Contato['plantas'], codigos: Uint8Array, codigoDaGrama: number, codigoDaRoca: number): Vegetacao {
  const { largura, altura } = gameData.mapa;
  const lotes = new Map<string, LoteDePeca>();
  let px = 44;
  const lote = (nome: string): LoteDePeca => {
    let l = lotes.get(nome);
    if (l === undefined) {
      const m = acervo.plantas.get(nome);
      if (m === undefined) throw new Error(`vegetacao: falta o modelo '${nome}'`);
      l = new LoteDePeca(cena, a, m, TETO[nome] ?? TETO_COMUM, nome !== 'capim');
      // ja nasce no nivel do zoom: sem isto a primeira imagem saia com todas as plantas de perto
      l.usar(nivelDeDetalhe((ALTURA[nome] ?? 1.3) * px, 0, DEGRAUS.arvore));
      lotes.set(nome, l);
    }
    return l;
  };
  /** O que o lado local viu por ultimo em cada celula. */
  const lembrados = new Map<string, RecursoNoTile>();
  const pes = new Map<string, Pe>();
  const rocado = new Set<string>();
  const celulas = new Map<string, readonly [number, number]>();
  const ler = (chave: string): readonly [number, number] => {
    let c = celulas.get(chave);
    if (c === undefined) { const [x, z] = chave.split(',').map(Number) as [number, number]; c = [x, z]; celulas.set(chave, c); }
    return c;
  };
  let lidos: GameState['recursos'] | null = null;
  let planejados: GameState['camposPlanejados'] | null = null;
  let geracao = -1;
  let tickLido = -1;
  let sujo = true;
  let janela = '';

  function modeloDe(gx: number, gz: number, r: RecursoNoTile, tick: number): { modelo: string; escala: number } | null {
    const tipo = gameData.recursos.tipos[r.tipo];
    const crescer = tipo?.reposicao?.ticksDeCrescer ?? 0;
    const cultura = CULTURA[r.tipo];
    if (cultura !== undefined) {
      if (r.quantidade <= 0) return null;
      const e = estagioDaCultura(r, tick, crescer) ?? 'pronto';
      const m = cultura[e] ?? '';
      return m === '' ? null : { modelo: m, escala: 1 };
    }
    const pedra = PEDRA[r.tipo];
    if (pedra !== undefined) {
      if (r.quantidade <= 0) return null;
      return { modelo: pedra, escala: 0.72 + 0.4 * Math.min(1, r.quantidade / Math.max(1, tipo?.rendimentoPorTile ?? 1)) };
    }
    if (r.tipo !== 'tree') return null;
    if (r.quantidade <= 0) return { modelo: 'toco', escala: 1 };
    const e = estadoDeCrescimento(r, tick, crescer);
    if (e === 'muda') return { modelo: 'muda', escala: 1 };
    if (e !== null) return { modelo: 'juazeiro', escala: e === 'crescendo_1' ? 0.42 : 0.68 };
    const especie = especieNoTile(gx, gz, r) ?? 'presente';
    const nome = ESPECIE[especie] ?? especie;
    if (nome === 'juazeiro' && secaNoTick(gx, gz, r.tipo, tick)) return { modelo: 'arvore-seca', escala: 1 };
    return { modelo: nome, escala: 1 };
  }

  /** O junco em volta da agua, em moitas: fica verde na seca, e e ele que diz de longe onde ha acude. */
  function juncoDaMargem(gx: number, gz: number, denso: number): void {
    const d = alturas.daAgua(gx + 0.5, gz + 0.5);
    if (d < -0.8 || d > 2) return;
    const moita = 0.5 + 0.5 * Math.sin(gx * 1.7 + Math.sin(gz * 1.1) * 2);
    for (let k = 0; k < denso * 2; k += 1) {
      if (daCelula(gx, gz, 70 + k) > moita * 0.8) continue;
      const x = gx + daCelula(gx, gz, 80 + k); const z = gz + daCelula(gx, gz, 90 + k);
      const perto = alturas.daAgua(x, z);
      if (perto < 0.28 || perto > 1.25 || solo.ocupado(x, z) > 0.22) continue;
      const v = daCelula(gx, gz, 100 + k);
      lote('capim').por(x, alturas.em(x, z) - 0.02, z, v * 6.283, 1, 0, 0, 1.0 + v * 0.9, 0.24 + v * 0.10, 0.40 + v * 0.10, 0.20, 1.12);
    }
  }

  function encher(): void {
    for (const l of lotes.values()) l.limpar();
    contato.limpar();
    const [x0, z0, x1, z1] = janela.split(',').map(Number) as [number, number, number, number];
    for (const p of pes.values()) {
      if (p.gx < x0 || p.gx >= x1 || p.gz < z0 || p.gz >= z1) continue;
      const lavoura = p.modelo.startsWith('milho') || p.modelo.startsWith('cana');
      const s1 = daCelula(p.gx, p.gz, 1); const s2 = daCelula(p.gx, p.gz, 2); const s3 = daCelula(p.gx, p.gz, 3);
      const x = p.gx + 0.5 + (lavoura ? 0 : (s1 - 0.5) * 0.24); const z = p.gz + 0.5 + (lavoura ? 0 : (s2 - 0.5) * 0.24);
      if (!lavoura) contato.por(x, z, (CONTATO[p.modelo] ?? 0.42) * p.escala);
      const t = 0.44 + s3 * 0.14;
      lote(p.modelo).por(x, alturas.em(x, z) - 0.015, z, lavoura ? (s1 > 0.5 ? Math.PI : 0) : s1 * 6.283, 1, 0, 0, p.escala * (lavoura ? 0.95 + s2 * 0.1 : 0.88 + s2 * 0.26), t * (0.97 + s1 * 0.1), t, t * (0.88 + s2 * 0.12), 1 + (SECA[p.modelo] ?? 0));
    }
    const capim = lote('capim'); const pedras = lote('pedras');
    // de longe o capim vira textura do chao
    const denso = capim.nivelEmUso === 0 ? 3 : capim.nivelEmUso === 1 ? 2 : 0;
    for (let gz = Math.max(0, z0); gz < Math.min(altura, z1); gz += 1) for (let gx = Math.max(0, x0); gx < Math.min(largura, x1); gx += 1) {
      const solto = codigos[gz * largura + gx] === codigoDaRoca;
      if (!solto && codigos[gz * largura + gx] !== codigoDaGrama) continue;
      const mata = Math.sin(gx * 0.23 + Math.sin(gz * 0.31) * 1.7) + Math.sin(gz * 0.19 + Math.sin(gx * 0.27) * 1.3);
      for (let k = 0; k < (solto ? Math.min(1, denso) : denso); k += 1) {
        const s = daCelula(gx, gz, 10 + k);
        if (s > 0.42 + mata * 0.26) continue;
        const x = gx + daCelula(gx, gz, 20 + k); const z = gz + daCelula(gx, gz, 30 + k);
        if (solo.ocupado(x, z) > 0.22) continue;
        const v = daCelula(gx, gz, 40 + k);
        const sombra = 0.78 + 0.30 * daCelula(gx, gz, 60 + k);
        capim.por(x, alturas.em(x, z) - 0.01, z, v * 6.283, 1, 0, 0, 0.75 + s * 1.3, (0.40 + v * 0.10) * sombra, (0.43 + v * 0.07) * sombra, 0.42 * sombra, 2);
      }
      if (daCelula(gx, gz, 50) < 0.035) {
        const x = gx + daCelula(gx, gz, 51); const z = gz + daCelula(gx, gz, 52);
        if (solo.ocupado(x, z) < 0.1) pedras.por(x, alturas.em(x, z) - 0.03, z, daCelula(gx, gz, 53) * 6.283, 1, 0, 0, 0.35 + daCelula(gx, gz, 54) * 0.6, 0.5, 0.5, 0.5, 1);
      }
    }
    for (let gz = Math.max(0, z0); gz < Math.min(altura, z1); gz += 1) for (let gx = Math.max(0, x0); gx < Math.min(largura, x1); gx += 1) juncoDaMargem(gx, gz, denso);
    for (const l of lotes.values()) l.enviar();
    contato.enviar();
    sujo = false;
  }

  return {
    rocado,
    sincronizar(estado, visao) {
      const { tick } = estado;
      const mudouOMundo = estado.recursos !== lidos || visao.geracao !== geracao || estado.camposPlanejados !== planejados;
      // a planta cresce sozinha: rever o estagio uma vez por segundo basta
      if (!mudouOMundo && tick - tickLido < 10 && tick >= tickLido) return;
      lidos = estado.recursos; geracao = visao.geracao; planejados = estado.camposPlanejados; tickLido = tick;
      if (mudouOMundo) {
        for (const chave of Object.keys(estado.recursos)) {
          const [gx, gz] = ler(chave);
          if (visao.vejo(gx, gz) || (visao.conheco(gx, gz) && !lembrados.has(chave))) lembrados.set(chave, estado.recursos[chave]!);
        }
        for (const chave of [...lembrados.keys()]) if (!(chave in estado.recursos)) { const [gx, gz] = ler(chave); if (visao.vejo(gx, gz)) lembrados.delete(chave); }
      }
      const vivos = new Set<string>();
      rocado.clear();
      for (const [chave, r] of lembrados) {
        const [gx, gz] = ler(chave);
        if (CULTURA[r.tipo] !== undefined) rocado.add(chave);
        const m = modeloDe(gx, gz, r, tick);
        if (m === null) continue;
        vivos.add(chave);
        const p = pes.get(chave);
        if (p === undefined) { pes.set(chave, { ...m, gx, gz }); sujo = true; }
        else if (p.modelo !== m.modelo || p.escala !== m.escala) { p.modelo = m.modelo; p.escala = m.escala; sujo = true; }
      }
      if (vivos.size !== pes.size) for (const chave of [...pes.keys()]) if (!vivos.has(chave)) { pes.delete(chave); sujo = true; }
    },
    enquadrar(v) {
      const r = retanguloVisto(v);
      const x0 = Math.floor((r.x0 - 2) / FATIA) * FATIA; const x1 = Math.ceil((r.x1 + 2) / FATIA) * FATIA;
      // o que esta ao sul da tela ainda pode subir para dentro dela
      const z0 = Math.floor((r.z0 - 2) / FATIA) * FATIA; const z1 = Math.ceil((r.z1 + 4) / FATIA) * FATIA;
      const nova = `${x0},${z0},${x1},${z1}`;
      px = v.pxPorCelula;
      if (nova !== janela) { janela = nova; sujo = true; }
      for (const nome of ['capim', 'pedras', ...pes.size > 0 ? lotes.keys() : []]) {
        const l = lote(nome);
        if (l.usar(nivelDeDetalhe((ALTURA[nome] ?? 1.3) * v.pxPorCelula, l.nivelEmUso, DEGRAUS.arvore))) sujo = true;
      }
      if (sujo) encher();
    },
    refazer() { sujo = true; },
    reiniciar() { lembrados.clear(); pes.clear(); rocado.clear(); lidos = null; planejados = null; geracao = -1; tickLido = -1; sujo = true; },
    descartar() { for (const l of lotes.values()) l.descartar(); lotes.clear(); },
  };
}
