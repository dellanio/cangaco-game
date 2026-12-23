// K-ARTE-PILOTO-RECORTE — a cena de prova: 24 x 18 celulas do mapa do sertao com uma vila pequena e uma tropa, montada com as
// regras de verdade (os mesmos predios, estoques e ordens da partida comum). Abre com `?recorte`; nao entra no menu nem mexe
// no que a campanha libera.
import { condicaoCheiaDoTipo } from '../../sim/condicao';
import { gameData } from '../../sim/data';
import { chaveDeTile } from '../../sim/estradas';
import { descobertoInicial } from '../../sim/nevoa';
import { comDonoDoTile, completarObra, createInitialState, ID_DO_ARMAZEM } from '../../sim/state';
import { step } from '../../sim/tick';
import type { GameState, Predio, PredioCompleto, Unidade } from '../../sim/state';

/** O recorte fica em volta do armazem da partida comum. As celulas abaixo estao escritas com ele em (29, 30), o lugar dele no
 *  mapa publicado; `naVila` leva a vila junto se o mapa inteiro mudar de lugar (a suite transladada). */
const armazem = gameData.economia.estadoInicial.predios.find((p) => p.id === ID_DO_ARMAZEM);
if (armazem === undefined) throw new Error('recorte: a partida comum nao tem armazem');
const desvio = { gx: armazem.gx - 29, gy: armazem.gy - 30 };
export const naVila = (gx: number, gy: number): { gx: number; gy: number } => ({ gx: gx + desvio.gx, gy: gy + desvio.gy });

/** O canto noroeste e o tamanho do recorte, em celulas. */
export const RECORTE = { ...naVila(23, 24), largura: 24, altura: 18 } as const;

interface Posto { readonly tipo: string; readonly gx: number; readonly gy: number; readonly entrada?: Record<string, number>; readonly saida?: Record<string, number> }
const PREDIOS: readonly Posto[] = [
  { tipo: 'storehouse', gx: 29, gy: 30, saida: { timber: 24, stone: 30, tree_trunk: 24, loaves: 12, wine: 6, gold: 10 } },
  { tipo: 'farm', gx: 23, gy: 31, saida: { corn: 2 } },
  { tipo: 'mill', gx: 39, gy: 28, entrada: { corn: 2 } },
  { tipo: 'bakery', gx: 34, gy: 31, entrada: { flour: 1 } },
];
const OBRA = { tipo: 'sawmill', gx: 41, gy: 32 } as const;
/** A rua do meio, os ramais das portas e a bifurcacao que sobe para o moinho. */
const RUA: readonly (readonly [number, number, number, number])[] = [[23, 34, 44, 34], [30, 33, 30, 33], [40, 31, 40, 33], [37, 35, 37, 37]];
/** Cada leira com a sua idade, em fracao do tempo de crescer: no ponto ao sul da rua, verde e broto ao lado da casa. O Rocado so
 *  alcanca duas celulas a partir do lote (data/production.json): roca mais longe ficaria no pe para sempre. */
const ROCADO: readonly (readonly [number, number, number])[] = [
  ...[21, 22, 23, 24, 25, 26, 27].map((gx) => [gx, 35, 1.6] as const),
  ...[27, 28].flatMap((gx) => [[gx, 31, 0.4], [gx, 32, 0.75], [gx, 33, 1.1]] as const),
];
const PLANTAS: readonly (readonly [number, number])[] = [[33, 29], [45, 29], [38, 26], [27, 28], [46, 36], [32, 40], [24, 40], [45, 40]];
const CIVIS: readonly (readonly [string, number, number])[] = [
  ['serf', 31, 34], ['serf', 33, 34], ['serf', 38, 34], ['serf', 28, 34], ['laborer', 41, 34], ['laborer', 43, 35],
  ['farmer', 25, 34], ['baker', 35, 35], ['baker', 39, 32], ['carpenter', 40, 34],
];

/** `meu` e o lado de quem olha: com 1, a mesma cena com os dois bandos trocados, para provar a tela do outro jogador. */
export function criarRecorte(semente: number, meu: 0 | 1 = 0): GameState {
  const dados = gameData;
  const base = createInitialState(semente, dados);
  const outro = 1 - meu;
  let n = base.proximoId;
  const novo = (letra: string): string => { n += 1; return `${letra}${String(n)}`; };
  const predios: Predio[] = PREDIOS.map((p) => {
    const def = dados.predios.find((d) => d.id === p.tipo);
    if (def === undefined) throw new Error(`recorte: '${p.tipo}' nao esta em data/buildings.json`);
    const pronto: PredioCompleto = completarObra({ id: novo('p'), lado: meu, tipo: p.tipo, ...naVila(p.gx, p.gy), estado: 'obra', hp: def.hp, obra: { faltam: {}, nivelamento: 0 } }, dados);
    return { ...pronto, estoque: { ...pronto.estoque, entrada: { ...pronto.estoque.entrada, ...p.entrada }, saida: { ...pronto.estoque.saida, ...p.saida } } };
  });
  const estradas: Record<string, true> = {};
  for (const [x0, y0, x1, y1] of RUA) for (let gy = y0; gy <= y1; gy += 1) for (let gx = x0; gx <= x1; gx += 1) estradas[chaveDeTile(naVila(gx, gy))] = true;
  // o mapa traz rocas em pousio neste canto; a vila de prova tem a dela, e pousio alheio so confundiria a recusa da obra
  const recursos = Object.fromEntries(Object.entries(base.recursos).filter(([, r]) => dados.recursos.tipos[r.tipo]?.aradura == null));
  const milho = dados.recursos.tipos['corn'];
  const mato = dados.recursos.tipos['tree'];
  if (milho === undefined || mato === undefined) throw new Error('recorte: faltam milho e arvore em data/resources.json');
  const crescer = milho.reposicao?.ticksDeCrescer ?? 0;
  for (const [gx, gy, idade] of ROCADO) recursos[chaveDeTile(naVila(gx, gy))] = { tipo: 'corn', quantidade: milho.rendimentoPorTile, semeadoEm: -Math.round(crescer * idade) };
  for (const [gx, gy] of PLANTAS) recursos[chaveDeTile(naVila(gx, gy))] = { tipo: 'tree', quantidade: mato.rendimentoPorTile };
  const unidades: Unidade[] = [];
  const nascer = (lado: number, tipo: string, gx: number, gy: number, direcao?: number): void => {
    unidades.push({ id: novo('u'), lado, tipo, ...naVila(gx, gy), fsm: 'ocioso', fsmData: {}, condicao: condicaoCheiaDoTipo(tipo, dados), ...(direcao === undefined ? {} : { direcao }) });
  };
  for (const [tipo, gx, gy] of CIVIS) nascer(meu, tipo, gx, gy);
  for (let i = 0; i < 6; i += 1) { nascer(meu, 'militia', 33 + i, 39, 4); nascer(meu, 'bowman', 33 + i, 38, 4); }
  nascer(meu, 'knight', 41, 38, 4);
  for (let i = 0; i < 5; i += 1) nascer(outro, 'militia', 58 + i, 44, 0);
  const estado: GameState = {
    ...comDonoDoTile(base, [...Object.keys(estradas), ...ROCADO.map(([gx, gy]) => chaveDeTile(naVila(gx, gy)))], meu), estradas, recursos, proximoId: n + 1, ladosHumanos: [meu],
    predios: { porId: Object.fromEntries(predios.map((p) => [p.id, p])), ordem: predios.map((p) => p.id) },
    unidades: { porId: Object.fromEntries(unidades.map((u) => [u.id, u])), ordem: unidades.map((u) => u.id) },
    // a serraria da obra pede a casa do lenhador; so o historico da sessao de prova muda, nao a regra
    tiposJaConstruidos: [...new Set(['schoolhouse', 'woodcutters', ...predios.filter((p) => p.estado === 'completo').map((p) => p.tipo)])],
  };
  // a obra entra pela porta de todo mundo: o comando de planta, no primeiro passo
  return step({ ...estado, descoberto: descobertoInicial(estado, dados) }, [{ type: 'PlaceBlueprint', buildingId: OBRA.tipo, ...naVila(OBRA.gx, OBRA.gy), lado: meu }], dados);
}
