// K-TELA-ROTEIRO-DA-CAMPANHA — a volta a Pianco: a vila de pe em volta da cacimba do Olho d'Agua, no mapa da fase 1, com o bando
// chegando pela rua do sul. So a pagina `?desfecho` monta esta cena; a sim segue as regras de sempre e a chuva e so da tela.
import { condicaoCheiaDoTipo } from '../../sim/condicao';
import { gameData } from '../../sim/data';
import type { GameData } from '../../sim/data/types';
import { chaveDeTile } from '../../sim/estradas';
import { criarFase } from '../../sim/fase';
import { completarObra } from '../../sim/state';
import type { GameState, Predio, PredioCompleto, Unidade } from '../../sim/state';

export const FASE_DO_DESFECHO = 'fase-01-pianco';
/** A cena foi desenhada com o armazem da fase 1 em (18, 20). Tudo aqui conta a partir dele: se o mapa andar, a vila anda junto. */
const ARMAZEM = gameData.campanha.fases.find((f) => f.id === FASE_DO_DESFECHO)?.lados[0]?.predios.find((p) => p.id === 'storehouse');
if (ARMAZEM === undefined) throw new Error('desfecho: a fase 1 nao tem armazem');
const [DX, DY] = [ARMAZEM.gx - 18, ARMAZEM.gy - 20];
/** Onde a camera para: entre a igreja e a beira da cacimba. */
export const CENTRO_DO_DESFECHO = { gx: 52 + DX, gy: 64 + DY } as const;
/** Onde o bando para: na boca da rua, entre a bodega e a padaria. */
export const PARADA_DO_BANDO = { gx: 44 + DX, gy: 66 + DY } as const;

const PREDIOS: readonly { readonly tipo: string; readonly gx: number; readonly gy: number; readonly saida?: Record<string, number>; readonly entrada?: Record<string, number> }[] = [
  { tipo: 'farm', gx: 34, gy: 60, saida: { corn: 3 } },
  { tipo: 'schoolhouse', gx: 40, gy: 60 },
  { tipo: 'church', gx: 45, gy: 60 },
  { tipo: 'storehouse', gx: 50, gy: 60, saida: { timber: 20, stone: 16, loaves: 20, wine: 8, corn: 12 } },
  { tipo: 'inn', gx: 39, gy: 66 },
  { tipo: 'bakery', gx: 46, gy: 66, entrada: { flour: 4 } },
  { tipo: 'mill', gx: 51, gy: 66, entrada: { corn: 4 } },
].map((p) => ({ ...p, gx: p.gx + DX, gy: p.gy + DY }));
const RUA: readonly (readonly [number, number, number, number])[] = [[34, 63, 57, 63], [36, 69, 56, 69], [44, 64, 44, 78]].map(([x0, y0, x1, y1]) => [x0! + DX, y0! + DY, x1! + DX, y1! + DY] as const);
const ROCADO: readonly (readonly [number, number])[] = [35, 36, 37, 38].flatMap((gx) => [[gx + DX, 64 + DY], [gx + DX, 65 + DY]] as const);
const CIVIS: readonly (readonly [string, number, number])[] = [
  ['serf', 48, 63], ['serf', 43, 63], ['serf', 52, 69], ['laborer', 56, 63], ['laborer', 41, 69], ['farmer', 37, 63], ['baker', 47, 69], ['baker', 52, 63], ['farmer', 57, 64],
];
/** Seis cabras e o capitao: nenhum dos vinte volta o mesmo, e nem todos voltam. */
const BANDO: readonly (readonly [string, number, number])[] = [
  ['knight', 44, 73], ['militia', 43, 75], ['militia', 44, 75], ['militia', 45, 75], ['bowman', 43, 76], ['bowman', 44, 76], ['axe_fighter', 45, 76],
];

export function criarDesfecho(dados: GameData): GameState {
  // sem a fase, sem a IA (a guerra acabou, e partida sem oponente nao termina) e sem nevoa
  const { fase: _fase, ia: _ia, descoberto: _descoberto, ...base } = criarFase(FASE_DO_DESFECHO, dados);
  let n = base.proximoId;
  const novo = (letra: string): string => { n += 1; return `${letra}${String(n)}`; };
  const predios: Predio[] = PREDIOS.map((p) => {
    const def = dados.predios.find((d) => d.id === p.tipo);
    if (def === undefined) throw new Error(`desfecho: '${p.tipo}' nao esta em data/buildings.json`);
    const pronto: PredioCompleto = completarObra({ id: novo('p'), lado: 0, tipo: p.tipo, gx: p.gx, gy: p.gy, estado: 'obra', hp: def.hp, obra: { faltam: {}, nivelamento: 0 } }, dados);
    return { ...pronto, estoque: { ...pronto.estoque, entrada: { ...pronto.estoque.entrada, ...p.entrada }, saida: { ...pronto.estoque.saida, ...p.saida } } };
  });
  const estradas: Record<string, true> = {};
  for (const [x0, y0, x1, y1] of RUA) for (let gy = y0; gy <= y1; gy += 1) for (let gx = x0; gx <= x1; gx += 1) estradas[chaveDeTile({ gx, gy })] = true;
  // a vila ocupa um chao que no comeco da campanha era mato: some a planta das ruas, dos lotes e de uma celula em volta
  const ocupada = (chave: string): boolean => {
    const [gx = 0, gy = 0] = chave.split(',').map(Number);
    return estradas[chave] !== undefined || PREDIOS.some((p) => gx >= p.gx - 1 && gx <= p.gx + 4 && gy >= p.gy - 1 && gy <= p.gy + 3);
  };
  const recursos = Object.fromEntries(Object.entries(base.recursos).filter(([chave]) => !ocupada(chave)));
  const milho = dados.recursos.tipos['corn'];
  if (milho === undefined) throw new Error('desfecho: falta o milho em data/resources.json');
  for (const [gx, gy] of ROCADO) recursos[chaveDeTile({ gx, gy })] = { tipo: 'corn', quantidade: milho.rendimentoPorTile, semeadoEm: -Math.round((milho.reposicao?.ticksDeCrescer ?? 0) * (0.5 + (gx - DX - 35) * 0.2)) };
  const unidades: Unidade[] = [...CIVIS, ...BANDO].map(([tipo, gx, gy]) => ({
    id: novo('u'), lado: 0, tipo, gx: gx + DX, gy: gy + DY, fsm: 'ocioso', fsmData: {}, condicao: condicaoCheiaDoTipo(tipo, dados), direcao: 0,
  }));
  return {
    ...base, estradas, recursos, proximoId: n + 1,
    predios: { porId: Object.fromEntries(predios.map((p) => [p.id, p])), ordem: predios.map((p) => p.id) },
    unidades: { porId: Object.fromEntries(unidades.map((u) => [u.id, u])), ordem: unidades.map((u) => u.id) },
  };
}

/** Os que voltam: a pagina manda subirem a rua assim que a cena abre. */
export const bandoDoDesfecho = (estado: GameState): string[] =>
  estado.unidades.ordem.filter((id) => BANDO.some(([tipo]) => estado.unidades.porId[id]?.tipo === tipo));
