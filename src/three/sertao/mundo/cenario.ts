// O cenario da fase na tela: muro, casario, portao, ancoradouro e feira de chao, no mesmo lote das casas. So desenho. O lado local so
// ve a peca do lugar que ja descobriu, e o portao como o viu por ultimo.
import { gameData } from '../../../sim/data';
import { faseDaCampanha } from '../../../sim/fase';
import type { GameState } from '../../../sim/state';
import type { Acervo } from '../acervo';
import type { FamiliaDePecas } from '../materia/familia-de-pecas';
import { DEGRAUS, nivelDeDetalhe } from '../nucleo/detalhe';
import type { VisaoLocal } from '../ponte/visao-local';
import type { Vista } from '../visao/camera';
import { retanguloVisto } from '../visao/camera';
import { POR_CELULA, RECUO_DA_AGUA } from './alturas';
import type { Alturas, LoteAplainado } from './alturas';
import { andarDoBicho, BICHOS } from './bichos';
import type { ManchasDoCenario } from './contato';
import { PECAS } from './paisagem';
import type { Paisagem, PecaDaPaisagem } from './paisagem';

/** Milissegundos que a folha do portao leva para abrir ou fechar. */
const GIRO_DO_PORTAO_MS = 1800;
/** O trapiche fica acima da agua: as sacas pisam nele. */
const ALTO_DO_TRAPICHE = 0.25;

export interface Portao { readonly x: number; readonly z0: number; readonly z1: number; readonly celulas: readonly (readonly [number, number])[]; readonly chaves: ReadonlySet<string> }

/** O portao da fase do mapa aberto, das celulas do dado dela: a dobradica no meio do muro, uma folha para cada ponta. */
export function portaoDoMapa(): Portao | null {
  const p = gameData.campanha.fases.find((f) => f.id === gameData.mapa.id)?.portao;
  if (p === undefined) return null;
  const xs = p.tiles.map((t) => t[0]); const zs = p.tiles.map((t) => t[1]);
  return {
    x: (Math.min(...xs) + Math.max(...xs) + 1) / 2, z0: Math.min(...zs), z1: Math.max(...zs) + 1,
    celulas: p.tiles.map((t) => [t[0], t[1]] as const), chaves: new Set(p.tiles.map(([x, z]) => `${x},${z}`)),
  };
}

/** Quantas sacas ainda esperam no trapiche: a parte do prazo que falta. */
export function sacasNoTrapiche(estado: GameState, quantas: number): number {
  const f = estado.fase;
  if (f === undefined) return quantas;
  const prazo = faseDaCampanha(f.id, gameData).objetivos.derrota.find((o) => o.tipo === 'prazo');
  if (prazo?.ticks === undefined) return quantas;
  return Math.max(0, Math.min(quantas, Math.ceil(quantas * (1 - (estado.tick - f.inicio) / prazo.ticks))));
}

/** O espelho da agua no ponto, ou o chao, onde nao ha agua por perto. */
export function espelhoOuChao(alturas: Alturas, x: number, z: number): number {
  const nivel = alturas.nivelDaAgua[Math.round(z * POR_CELULA) * alturas.nx + Math.round(x * POR_CELULA)];
  return nivel === undefined || Number.isNaN(nivel) ? alturas.em(x, z) : Math.max(alturas.em(x, z), nivel - RECUO_DA_AGUA);
}

/** Onde cada peca parada se apoia. O que boia fica no espelho da agua, e o pano de muro no ponto mais alto do chao dele, para o
 *  passeio correr numa linha so. As rasteiras ficam de fora: seguem o chao, que muda com as casas. */
export function pousos(pecas: readonly PecaDaPaisagem[], alturas: Alturas): ReadonlyMap<PecaDaPaisagem, number> {
  const doPano = new Map<number, number>();
  for (const p of pecas) if (p.pano >= 0) for (const [x, z] of p.celulas) doPano.set(p.pano, Math.max(doPano.get(p.pano) ?? -Infinity, alturas.em(x + 0.5, z + 0.5)));
  return new Map(pecas.filter((p) => !p.rasteira).map((p) => [p, p.pano >= 0 ? doPano.get(p.pano)! : PECAS[p.peca]?.boia === true ? espelhoOuChao(alturas, p.x, p.z) : alturas.em(p.x, p.z)]));
}

/** O quarto numero da tinta que diz ao material que a peca e muro caiado (`materia/peca.ts`). */
export const MURO = 0.5;
/** Abaixo desta altura, em celulas, a peca se le como chao. */
const RENTE = 0.2;
/** O nivel de detalhe da peca. Casa e barco vao pelo proprio alto; a peca miuda vai pelo tamanho da celula, porque numa fila dela o que
 *  se ve de longe e a fila, e a caixa do nivel mais simples apareceria no zoom de trabalho. */
export function nivelDaPeca(peca: string, pxPorCelula: number, atual: number): number {
  const alto = PECAS[peca]?.alto ?? 1;
  return alto >= 1.5 ? nivelDeDetalhe(alto * pxPorCelula, atual, DEGRAUS.predio) : nivelDeDetalhe(pxPorCelula, atual, DEGRAUS.arvore);
}

/** De onde sai fumaca: a boca da chamine ou do tacho, em celulas. */
export interface Fumaca { readonly chave: string; readonly x: number; readonly y: number; readonly z: number }
/** O que se mexe a vista no ultimo quadro. `andando`: dos bichos, os que nao estao parados de vez. */
export interface Vida { readonly bichos: number; readonly andando: number; readonly fumacas: number; readonly varais: number }

export interface Cenario {
  /** Quantas pecas a paisagem tem e quantas foram mandadas no ultimo quadro. */
  readonly pecas: number;
  readonly desenhadas: number;
  /** 0 fechado, 1 aberto. */
  readonly portao: number;
  readonly sacas: number;
  readonly vida: Vida;
  readonly fumacas: readonly Fumaca[];
  /** Bicho solto e fumaca do ultimo quadro, so do lugar que o lado local esta vendo. */
  aVista(): readonly PecaDaPaisagem[];
  /** Movimento e fumaca do cenario: sem ele a peca fica parada no lugar. */
  animar(sim: boolean): void;
  sincronizar(estado: GameState, visao: VisaoLocal, casas: readonly LoteAplainado[]): void;
  /** `segundos`: o relogio do jogo, que para na pausa. */
  desenhar(v: Vista, deltaMs: number, segundos: number): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarCenario(familia: FamiliaDePecas, acervo: Acervo, alturas: Alturas, paisagem: Paisagem, portao: Portao | null, manchas: ManchasDoCenario): Cenario {
  const pecas = new Map<string, number>();
  for (const p of [...paisagem.pecas, ...paisagem.sacas]) pecas.set(p.peca, familia.indice(p.peca));
  if (portao !== null) pecas.set('folha-do-portao', familia.indice('folha-do-portao'));
  for (const [nome, i] of pecas) if (i < 0) throw new Error(`cenario: falta o modelo '${nome}' (acervo com ${acervo.cenario.size})`);
  let aberto = 0; let alvo = 0; let pronto = false;
  let sacas = paisagem.sacas.length;
  let desenhadas = 0;
  let geracao = -1; let ruas: unknown = null; let lotes: readonly LoteAplainado[] = [];
  const conhecidas: PecaDaPaisagem[] = [];
  let vejo: (x: number, z: number) => boolean = () => false;
  let animado = true;
  const fumacas: Fumaca[] = []; const aVista: PecaDaPaisagem[] = [];
  let bichos = 0; let andando = 0; let varais = 0;
  let portaoConhecido = false;
  const pouso = pousos(paisagem.pecas, alturas);
  const debaixoDeCasa = (p: PecaDaPaisagem): boolean => lotes.some((l) => p.x > l.x0 - 0.3 && p.x < l.x1 + 0.3 && p.z > l.z0 - 0.3 && p.z < l.z1 + 0.3);
  const trapiche = paisagem.pecas.find((p) => p.peca === 'trapiche');
  const tabuado = trapiche === undefined ? 0 : pouso.get(trapiche)! + ALTO_DO_TRAPICHE;
  function por(p: PecaDaPaisagem, y = pouso.get(p) ?? alturas.em(p.x, p.z)): void {
    const x = p.assento?.x ?? p.x; const z = p.assento?.z ?? p.z; const escala = p.assento?.escala ?? 1;
    // a alvenaria nao leva tinta: no lugar do vermelho vai a altura da capa, e o meio no quarto numero diz que e muro
    const capa = PECAS[p.peca]!.capa;
    familia.por(pecas.get(p.peca)!, x, y, z, p.giro, 1, 0, 0, escala, capa ?? p.tinta[0], p.tinta[1], p.tinta[2], capa === undefined ? 0 : MURO);
    desenhadas += 1;
    const pe = PECAS[p.peca]!.pe;
    if (pe !== undefined) manchas.por(x, z, pe[0] * escala, pe[1] * escala, p.giro, PECAS[p.peca]!.alto < RENTE ? 0.33 : 1);
  }
  /** O bicho e do agora: quem so se lembra do lugar nao sabe onde ele anda. */
  function porBicho(p: PecaDaPaisagem, segundos: number): void {
    if (!p.celulas.some(([x, z]) => vejo(x, z))) return;
    const a = andarDoBicho(p.peca, p.x, p.z, animado ? segundos : 0);
    const x = p.x + a.dx; const z = p.z + a.dz; const giro = a.giro ?? p.giro;
    familia.por(pecas.get(p.peca)!, x, alturas.em(x, z) + (animado ? a.dy : 0), z, giro, 1, 0, animado ? a.cabeca : 0, 1, p.tinta[0], p.tinta[1], p.tinta[2], 0);
    const pe = PECAS[p.peca]!.pe;
    if (pe !== undefined) manchas.por(x, z, pe[0], pe[1], giro);
    desenhadas += 1; bichos += 1; if (animado) andando += 1;
    aVista.push(p);
  }
  function soprar(p: PecaDaPaisagem): void {
    const boca = acervo.cenario.get(p.peca)?.ancoras['fumaca'];
    if (!animado || boca === undefined || !p.celulas.some(([x, z]) => vejo(x, z))) return;
    const x = p.assento?.x ?? p.x; const z = p.assento?.z ?? p.z; const escala = p.assento?.escala ?? 1; const c = Math.cos(p.giro) * escala; const s = Math.sin(p.giro) * escala;
    fumacas.push({ chave: `${p.x},${p.z}`, x: x + boca.x * c + boca.z * s, y: (pouso.get(p) ?? alturas.em(p.x, p.z)) + boca.y * escala, z: z - boca.x * s + boca.z * c });
    aVista.push(p);
  }
  return {
    get vida() { return { bichos, andando, fumacas: fumacas.length, varais }; },
    get fumacas() { return fumacas; },
    aVista: () => aVista,
    animar(sim) { animado = sim; },
    get pecas() { return paisagem.pecas.length; },
    get desenhadas() { return desenhadas; },
    get portao() { return aberto; },
    get sacas() { return sacas; },
    sincronizar(estado, visao, casas) {
      vejo = visao.vejo;
      sacas = sacasNoTrapiche(estado, paisagem.sacas.length);
      if (portao !== null) {
        // quem nunca viu o portao nao sabe dele; a primeira vista ja mostra a folha onde ela esta, sem girar na frente de quem chega
        const conhecido = portao.celulas.some(([x, z]) => visao.conheco(x, z));
        alvo = !conhecido || [...portao.chaves].some((c) => visao.recursos.has(c)) ? 0 : 1;
        if (!pronto || !portaoConhecido) aberto = alvo;
        portaoConhecido = conhecido;
      }
      const mudaramAsCasas = lotes.length !== casas.length || lotes.some((l, i) => l.x0 !== casas[i]!.x0 || l.z0 !== casas[i]!.z0);
      if (pronto && visao.geracao === geracao && visao.estradas === ruas && !mudaramAsCasas) return;
      pronto = true; geracao = visao.geracao; ruas = visao.estradas; lotes = [...casas];
      conhecidas.length = 0;
      for (const p of paisagem.pecas) {
        if (!p.celulas.some(([x, z]) => visao.conheco(x, z))) continue;
        if (p.rasteira && (debaixoDeCasa(p) || p.celulas.some(([x, z]) => `${x},${z}` in visao.estradas || visao.recursos.has(`${x},${z}`)))) continue;
        conhecidas.push(p);
      }
    },
    desenhar(v, deltaMs, segundos) {
      desenhadas = bichos = andando = varais = 0; fumacas.length = 0; aVista.length = 0;
      if (pecas.size === 0) return;
      aberto = alvo > aberto ? Math.min(alvo, aberto + deltaMs / GIRO_DO_PORTAO_MS) : Math.max(alvo, aberto - deltaMs / GIRO_DO_PORTAO_MS);
      for (const [nome, i] of pecas) { familia.usar(i, nivelDaPeca(nome, v.pxPorCelula, familia.nivelDe(i))); familia.limpar(i); }
      manchas.limpar();
      const r = retanguloVisto(v);
      const fora = (p: { readonly x: number; readonly z: number }): boolean => p.x < r.x0 - 3 || p.x > r.x1 + 3 || p.z < r.z0 - 3 || p.z > r.z1 + 5;
      for (const p of conhecidas) {
        if (fora(p)) continue;
        if (p.peca in BICHOS) { porBicho(p, segundos); continue; }
        por(p);
        if (p.acesa === true) soprar(p);
        if (PECAS[p.peca]!.varal === true) varais += 1;
      }
      manchas.enviar();
      // embarcam primeiro as da frente da lista
      for (let i = paisagem.sacas.length - sacas; i < paisagem.sacas.length; i += 1) {
        const p = paisagem.sacas[i]!;
        if (!fora(p) && conhecidas.some((t) => t.peca === 'trapiche')) por(p, tabuado);
      }
      if (portao === null || !portaoConhecido || fora({ x: portao.x, z: portao.z0 })) return;
      // a folha sai da dobradica para +x; fechada, as duas se encontram no meio do vao
      const macio = aberto * aberto * (3 - 2 * aberto);
      const i = pecas.get('folha-do-portao')!; const y = alturas.em(portao.x, (portao.z0 + portao.z1) / 2);
      familia.por(i, portao.x, y, portao.z0 + 0.04, -(1 - macio) * (Math.PI / 2), 1, 0, 0, 1, 1, 1, 1, 0);
      familia.por(i, portao.x, y, portao.z1 - 0.04, (1 - macio) * (Math.PI / 2), 1, 0, 0, 1, 1, 1, 1, 0);
      desenhadas += 2;
    },
    reiniciar() { pronto = false; geracao = -1; ruas = null; lotes = []; conhecidas.length = 0; portaoConhecido = false; aberto = alvo = 0; },
    descartar() { conhecidas.length = 0; },
  };
}
