/**
 * K-TELA-ROTEIRO-DA-CAMPANHA — o que a campanha diz: abertura, falas dos marcos, objetivos, motivo da derrota e fecho.
 * Le o estado e `data/roteiro-da-campanha.json`; nao muda nada. Puro e sem DOM, como `campanha.ts`.
 */
import roteiro from '../data/roteiro-da-campanha.json';
import type { GameData, ObjetivoDaFaseData } from './sim/data/types';
import { faseDaCampanha } from './sim/fase';
import type { GameState } from './sim/state';
import { motivoDaDerrota, objetivosCumpridos } from './sim/systems/fase';

export interface Fala { readonly quem: string; readonly texto: string }
export interface Lugar { readonly nome: string; readonly gx: number; readonly gy: number }
export interface RoteiroDaFase {
  readonly objetivos: readonly string[];
  readonly prazo?: string;
  readonly proteger?: string;
  readonly lugares: readonly Lugar[];
  readonly abertura: readonly Fala[];
  readonly marcos: Readonly<Record<string, readonly Fala[]>>;
  readonly fecho: readonly Fala[];
  readonly derrota: Readonly<Record<string, string>>;
}
export interface Personagem { readonly nome: string; readonly retrato: string | null }

export const textosDoRoteiro = roteiro.textos;
export const DESFECHO: readonly Fala[] = roteiro.desfecho;
const fases = roteiro.fases as unknown as Readonly<Record<string, RoteiroDaFase>>;
const personagens = roteiro.personagens as Readonly<Record<string, Personagem>>;
const NARRADOR: Personagem = { nome: '', retrato: null };

export const roteiroDaFase = (id: string): RoteiroDaFase | null => fases[id] ?? null;
export const personagem = (id: string): Personagem => personagens[id] ?? NARRADOR;

/** As falas dos marcos que aconteceram neste passo. */
export function falasDoPasso(estado: GameState): readonly Fala[] {
  const r = estado.fase === undefined ? null : roteiroDaFase(estado.fase.id);
  if (r === null) return [];
  return estado.events.flatMap((e) => (e.type === 'phase-milestone' ? r.marcos[e.marco] ?? [] : []));
}

/** Tudo o que ja foi dito, na ordem: a abertura e as falas dos marcos gravados no estado. */
export function falasJaDitas(estado: GameState): readonly Fala[] {
  const r = estado.fase === undefined ? null : roteiroDaFase(estado.fase.id);
  if (r === null) return [];
  const ordem = Object.keys(r.marcos);
  const ditos = Object.entries(estado.fase?.marcos ?? {}).sort(([a, ta], [b, tb]) => ta - tb || ordem.indexOf(a) - ordem.indexOf(b));
  return [...r.abertura, ...ditos.flatMap(([id]) => r.marcos[id] ?? [])];
}

/** Quantos segundos a fala fica no canto. */
export const segundosDaFala = (f: Fala): number => roteiro.leitura.base_segundos + f.texto.length * roteiro.leitura.porLetra_segundos;

/** `m:ss`, para cima: o jogador le quanto ainda tem. */
export function tempoQueFalta(ticks: number, tickMs: number): string {
  const s = Math.max(0, Math.ceil((ticks * tickMs) / 1000));
  return `${String(Math.floor(s / 60))}:${String(s % 60).padStart(2, '0')}`;
}

export interface LinhaDoObjetivo { readonly texto: string; readonly andamento: string | null; readonly feito: boolean }
export interface ObjetivosNaTela {
  readonly linhas: readonly LinhaDoObjetivo[];
  readonly proteger: string | null;
  /** O prazo de derrota: `aperta` quando falta menos de um quinto dele. */
  readonly prazo: { readonly texto: string; readonly aperta: boolean } | null;
  readonly lugares: readonly Lugar[];
}

const trocar = (modelo: string, valores: Readonly<Record<string, string | number>>): string =>
  Object.entries(valores).reduce((t, [k, v]) => t.split(`{${k}}`).join(String(v)), modelo);

/** O andamento de um objetivo. So conta o que o proprio jogador fez ou ja sabe: nunca quantos inimigos restam vivos. */
function andamentoDe(estado: GameState, o: ObjetivoDaFaseData, i: number, dados: GameData): string | null {
  const f = estado.fase;
  if (f === undefined) return null;
  const textos = roteiro.textos.andamento;
  const contado = f.contagem[`v${String(i)}`] ?? 0;
  switch (o.tipo) {
    case 'destruir': {
      if (o.alvo === 'tropas') return null;
      const conta = (tipo: string): boolean => o.predios === undefined || o.predios.includes(tipo);
      const total = faseDaCampanha(f.id, dados).lados.find((l) => l.lado === o.lado)?.predios.filter((p) => conta(p.id)).length ?? 0;
      if (total < 2) return null;
      const dePe = estado.predios.ordem.filter((id) => { const p = estado.predios.porId[id]; return p !== undefined && p.lado === o.lado && conta(p.tipo); }).length;
      return trocar(textos.predios, { n: Math.max(0, total - dePe), total });
    }
    case 'sobreviver': return trocar(textos.ondas, { n: f.ondasDisparadas, total: o.ondas ?? 0 });
    case 'manter': return trocar(textos.tempo, { tempo: tempoQueFalta((o.ticks ?? 0) - contado, dados.tempo.tickMs) });
    case 'capturar': return contado === 0 ? null : trocar(textos.captura, { n: Math.min(100, Math.floor((100 * contado) / dados.campanha.captura.ticks)) });
    default: return null;
  }
}

/** Os objetivos como a tela os mostra, ou `null` fora da campanha. */
export function objetivosNaTela(estado: GameState, dados: GameData): ObjetivosNaTela | null {
  const f = estado.fase;
  const r = f === undefined ? null : roteiroDaFase(f.id);
  if (f === undefined || r === null) return null;
  const { vitoria, derrota } = faseDaCampanha(f.id, dados).objetivos;
  const feitos = objetivosCumpridos(estado, dados);
  const linhas = vitoria.map((o, i) => ({
    texto: r.objetivos[i] ?? '', feito: feitos[i] === true, andamento: feitos[i] === true ? null : andamentoDe(estado, o, i, dados),
  }));
  const limite = derrota.find((o) => o.tipo === 'prazo')?.ticks;
  const falta = limite === undefined ? 0 : limite - (estado.tick - f.inicio);
  const prazo = limite === undefined || r.prazo === undefined ? null
    : { texto: trocar(r.prazo, { tempo: tempoQueFalta(falta, dados.tempo.tickMs) }), aperta: falta * 5 < limite };
  return { linhas, prazo, proteger: r.proteger ?? null, lugares: r.lugares };
}

/** Por que se perdeu, no texto da fase ou no geral. `null` sem derrota. */
export function motivoEmTexto(estado: GameState, dados: GameData): string | null {
  const o = motivoDaDerrota(estado, dados);
  if (o === null || estado.fase === undefined) return null;
  const chave = o.alvo === 'tropas' ? 'perderTropas' : o.unidade === undefined ? o.tipo : 'perderUnidade';
  return roteiroDaFase(estado.fase.id)?.derrota[chave] ?? (roteiro.derrotas as Readonly<Record<string, string>>)[chave] ?? null;
}
