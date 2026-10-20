/**
 * J-COMBATE-TIMES-E-QUATRO-LADOS (M6, tarefa 1) — a medida que abre (ou nao) a fase: uma escaramuca com TODAS as vilas do mapa de
 * sala jogadas pela IA (sem comando de ninguem), rodando o `step` sem tela, e o tempo de cada tick. HARNESS: usado pelo Node
 * (`tools/medir-tick.js`) e pela pagina de `tools/medida/` no navegador. Fora de `sim/`: aqui pode usar relogio.
 */
import { criarPartidaEmRede } from '../../src/sim/cenario';
import type { LadoDaPartidaEmRede } from '../../src/sim/cenario';
import { dadosDaSala, mapaDeSala } from '../../src/sim/mapas-de-sala';
import { step } from '../../src/sim/tick';

export interface MedidaDeTick {
  readonly mapa: string;
  readonly semPaz: boolean;
  readonly lados: number;
  readonly ticks: number;
  readonly mediaMs: number;
  readonly p50Ms: number;
  readonly p95Ms: number;
  readonly p99Ms: number;
  readonly maxMs: number;
  readonly totalMs: number;
  /** A media, o p95 e o p99 por janela de 3 000 ticks (5 min de jogo): para ver se o custo cresce com a partida. */
  readonly porJanela: ReadonlyArray<{ readonly de: number; readonly mediaMs: number; readonly p95Ms: number }>;
  /** Unidades vivas no fim (o custo depende delas) e as vilas que sobraram. */
  readonly unidadesNoFim: number;
  readonly prediosNoFim: number;
}

const percentil = (ordenado: readonly number[], p: number): number => ordenado[Math.min(ordenado.length - 1, Math.floor(ordenado.length * p))] ?? 0;

/** `semPaz`: a paz acaba no tick 0 e as vilas se atacam (o pior caso: a luta de quatro IAs, nao so a economia). */
export function medirTicks(mapa: string, ticks: number, semente = 7, semPaz = false): MedidaDeTick {
  const sala = mapaDeSala(mapa);
  if (sala === undefined) throw new Error(`medir: '${mapa}' nao e mapa de sala`);
  const dados = dadosDaSala(mapa);
  const lados: LadoDaPartidaEmRede[] = sala.inicios.map((i) => ({ lado: i.lado, tipo: 'ia', dificuldade: 'normal', nome: `IA${i.lado}`, faccao: 'sertao' }));
  let estado = criarPartidaEmRede(mapa, semente, lados, dados);
  if (semPaz) {
    const { pazAteTick: _paz, ...resto } = estado;
    estado = resto;
  }
  const tempos: number[] = new Array<number>(ticks);
  const t0 = performance.now();
  for (let t = 0; t < ticks; t += 1) {
    const a = performance.now();
    estado = step(estado, [], dados);
    tempos[t] = performance.now() - a;
  }
  const totalMs = performance.now() - t0;
  const ordenado = [...tempos].sort((x, y) => x - y);
  const janela = 3000;
  const porJanela: Array<{ de: number; mediaMs: number; p95Ms: number }> = [];
  for (let de = 0; de < ticks; de += janela) {
    const parte = tempos.slice(de, de + janela);
    const o = [...parte].sort((x, y) => x - y);
    porJanela.push({ de, mediaMs: parte.reduce((a, b) => a + b, 0) / parte.length, p95Ms: percentil(o, 0.95) });
  }
  return {
    mapa, semPaz, lados: lados.length, ticks,
    mediaMs: tempos.reduce((a, b) => a + b, 0) / ticks, p50Ms: percentil(ordenado, 0.5), p95Ms: percentil(ordenado, 0.95), p99Ms: percentil(ordenado, 0.99),
    maxMs: ordenado[ordenado.length - 1] ?? 0, totalMs, porJanela,
    unidadesNoFim: estado.unidades.ordem.length, prediosNoFim: estado.predios.ordem.length,
  };
}
