/**
 * K-COMBATE-GRUPO-PERMANENTE — a tropa e um bando com lider, fileiras, ordem e memoria. Aceite no BUILD_PLAN.md (Fase K,
 * bloco B2). Quem sai do quartel de verdade esta no fim; os outros casos poem o soldado novo no campo entre dois passos.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import type { Command } from '../src/sim/commands';
import { classeDeTropa, grupoDaUnidade } from '../src/sim/grupos';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { criarGravador, reproduzir } from '../src/gravacao';
import { carregar, salvar, VERSAO_DO_SAVE } from '../src/sim/save';
import { completarObra, LADO_DO_JOGADOR } from '../src/sim/state';
import type { GameState, GrupoMilitar, PredioCompleto, Unidade } from '../src/sim/state';
import { tilesDaFormacao } from '../src/sim/systems/marcha';
import { alcancavelAPe } from '../src/sim/alcance';
import { tileAndavel } from '../src/sim/pathfinding';
import { step } from '../src/sim/tick';
import { campoAberto, campoVazio, com, eventosDe, OESTE, soldado, SUL } from './helpers/campo-de-batalha';
import { gravarEvidencia } from './helpers/evidence';

const base = campoVazio();
const canto = campoAberto(base, 30, 12);
const em = (dx: number, dy: number): { gx: number; gy: number } => ({ gx: canto.gx + dx, gy: canto.gy + dy });
const homem = (id: string, dx: number, dy: number, tipo = 'militia', lado = 0, direcao = SUL): Unidade => soldado(id, tipo, lado, em(dx, dy).gx, em(dx, dy).gy, direcao);
const fila = (prefixo: string, n: number, dx: number, dy: number, tipo = 'militia', lado = 0, porFila = 6): Unidade[] =>
  Array.from({ length: n }, (_, i) => homem(`${prefixo}${i}`, dx + (i % porFila), dy + Math.floor(i / porFila), tipo, lado));
const andar = (s: GameState, n: number, comandos: readonly Command[] = []): GameState => {
  let atual = step(s, comandos, gameData);
  for (let i = 1; i < n; i += 1) atual = step(atual, [], gameData);
  return atual;
};
const bandos = (s: GameState): readonly GrupoMilitar[] => s.grupos?.lista ?? [];
const doHomem = (s: GameState, id: string): GrupoMilitar => {
  const g = grupoDaUnidade(s, id);
  if (g === null) throw new Error(`${id} sem bando`);
  return g;
};
const marchar = (unidades: readonly string[], dx: number, dy: number, extra: { direcao?: number; colunas?: number } = {}): Command =>
  ({ type: 'MoveUnits', unidades, destino: em(dx, dy), ...extra });
const ids = (us: readonly Unidade[]): string[] => us.map((x) => x.id);

/** O que esta errado nos bandos, em palavras; vazio e o que se espera. */
function defeitos(s: GameState): string[] {
  const erros: string[] = [];
  const onde = new Map<string, string>();
  const vistos = new Set<string>();
  for (const g of bandos(s)) {
    if (vistos.has(g.id)) erros.push(`${g.id} repetido`);
    vistos.add(g.id);
    if (g.membros.length === 0) erros.push(`${g.id} vazio`);
    for (const id of g.membros) {
      const u = s.unidades.porId[id];
      if (u === undefined) { erros.push(`${g.id} tem ${id}, que nao existe`); continue; }
      if (u.lado !== g.lado) erros.push(`${id} e do lado ${String(u.lado)} no bando do lado ${String(g.lado)}`);
      if (classeDeTropa(u.tipo, gameData) !== g.classe) erros.push(`${id} (${u.tipo}) no bando de ${g.classe}`);
      if (onde.has(id)) erros.push(`${id} em ${String(onde.get(id))} e em ${g.id}`);
      onde.set(id, g.id);
    }
    if (g.colunas < 1 || !Number.isInteger(g.colunas)) erros.push(`${g.id} com ${String(g.colunas)} colunas`);
  }
  const militares = new Set([...gameData.unidades.militares.tipos, ...gameData.unidades.mercenarios.tipos].map((t) => t.id));
  for (const id of s.unidades.ordem) if (militares.has(s.unidades.porId[id]?.tipo ?? '') && !onde.has(id)) erros.push(`${id} sem bando`);
  return erros;
}

describe('K-COMBATE-GRUPO-PERMANENTE — a invariante', () => {
  it('batalha 60 x 60 de quatro classes: a cada passo, todo militar vivo esta em um bando so', () => {
    const tropa = (p: string, lado: number, dx: number): Unidade[] => [
      ...fila(`${p}m`, 24, dx, 0, 'militia', lado), ...fila(`${p}l`, 12, dx, 4, 'lance_carrier', lado),
      ...fila(`${p}b`, 18, dx, 6, 'bowman', lado), ...fila(`${p}c`, 5, dx, 9, 'knight', lado), homem(`${p}p`, dx + 5, 9, 'priest', lado),
    ];
    const a = tropa('a', 0, 1);
    const b = tropa('b', 1, 22);
    const luta = (t: readonly Unidade[]): string[] => ids(t.filter((x) => x.tipo !== 'priest'));
    let s = step(com(base, ...a, ...b), [
      { type: 'AttackUnit', unidades: luta(a), alvo: 'bm0' }, { type: 'AttackUnit', unidades: luta(b), alvo: 'am0', lado: 1 },
    ], gameData);
    expect(eventosDe(s.events, 'command-rejected')).toEqual([]);
    let mortes = 0;
    for (let t = 0; t < 600; t += 1) {
      const erros = defeitos(s);
      if (erros.length > 0) expect(erros, `passo ${String(t)}`).toEqual([]);
      // ordens novas no meio da luta, a parte dos bandos
      const vivos = ids(a).filter((id) => s.unidades.porId[id] !== undefined);
      s = step(s, t % 90 === 40 ? [marchar(vivos.filter((_, i) => i % 3 === 0), 6, 10)] : [], gameData);
      mortes += eventosDe(s.events, 'unit-killed').length;
    }
    expect(mortes, 'a batalha mata gente').toBeGreaterThan(5);
    gravarEvidencia('K-COMBATE-GRUPO-PERMANENTE', { mortes, bandos: bandos(s).map((g) => ({ id: g.id, lado: g.lado, classe: g.classe, membros: g.membros.length })) });
  });
});

describe('K-COMBATE-GRUPO-PERMANENTE — a ordem e dos bandos', () => {
  it('parte de um bando: os escolhidos formam um, e quem sobra fica no antigo, com lider novo', () => {
    const nove = fila('a', 9, 2, 2, 'militia', 0, 3);
    let s = andar(com(base, ...nove), 1, [marchar(ids(nove), 10, 4)]);
    const todos = doHomem(s, 'a0');
    expect(todos.membros).toHaveLength(9);
    const lider = todos.membros[0] as string;
    const escolhidos = todos.membros.slice(0, 4);
    s = andar(s, 1, [marchar(escolhidos, 20, 4)]);
    const novo = doHomem(s, lider);
    expect(new Set(novo.membros)).toEqual(new Set(escolhidos));
    expect(novo.membros[0], 'o primeiro da lista lidera').toBe(lider);
    const antigo = bandos(s).find((g) => g.id === todos.id);
    expect(new Set(antigo?.membros)).toEqual(new Set(todos.membros.slice(4)));
    expect(antigo?.membros[0]).not.toBe(lider);
    expect(defeitos(s)).toEqual([]);
  });

  it('a mesma selecao de novo conserva o bando, o lider e as fileiras escolhidas', () => {
    const seis = fila('a', 6, 2, 2);
    let s = andar(com(base, ...seis), 1, [marchar(ids(seis), 10, 4, { colunas: 2 })]);
    const antes = doHomem(s, 'a0');
    expect(antes).toMatchObject({ colunas: 2, colunasFixas: true });
    s = andar(s, 30, [marchar([...ids(seis)].reverse(), 14, 6)]);
    expect(doHomem(s, 'a0')).toMatchObject({ id: antes.id, colunas: 2, colunasFixas: true });
    expect(doHomem(s, 'a0').membros[0]).toBe(antes.membros[0]);
    expect(bandos(s)).toHaveLength(1);
  });

  it('selecao mista: um bando por classe, a frente adiante, atirador atras e cavalo ao lado', () => {
    const tropa = [...fila('b', 6, 1, 1, 'bowman'), ...fila('m', 6, 1, 3), ...fila('c', 3, 1, 5, 'knight')];
    let s = andar(com(base, ...tropa), 1, [marchar(ids(tropa), 14, 4, { direcao: SUL })]);
    expect(bandos(s).map((g) => g.classe).sort()).toEqual(['corpoACorpo', 'distancia', 'montado']);
    // a ordem acaba na conferida seguinte a de todos estarem no lugar
    for (let t = 0; t < 300 && bandos(s).some((g) => g.ordem !== undefined); t += 1) s = step(s, [], gameData);
    const onde = (p: string): Unidade[] => tropa.filter((x) => x.id.startsWith(p)).map((x) => s.unidades.porId[x.id] as Unidade);
    const fundoDaFrente = Math.min(...onde('m').map((x) => x.gy));
    expect(Math.max(...onde('m').map((x) => x.gy)), 'a frente no destino').toBe(em(14, 4).gy);
    expect(onde('b').every((x) => x.gy < fundoDaFrente), 'atiradores atras').toBe(true);
    // virado para o sul, a direita da tropa e o oeste
    expect(onde('c').every((x) => x.gx < Math.min(...onde('m').map((y) => y.gx))), 'cavalaria no flanco').toBe(true);
    expect(onde('c').some((x) => x.gy === em(14, 4).gy)).toBe(true);
    expect(tropa.every((x) => s.unidades.porId[x.id]?.direcao === SUL)).toBe(true);
    expect(bandos(s).every((g) => g.ordem === undefined && g.lugar !== undefined), 'chegou: a toa, com lugar').toBe(true);
  });

  it('a ordem do bando e a que foi dada, e a ordem nova troca a antiga', () => {
    const seis = fila('a', 6, 2, 2);
    const alvo = { ...homem('alvo', 24, 4, 'militia', 1), hp: 999 };
    let s = andar(com(base, ...seis, alvo), 1, [{ type: 'AttackUnit', unidades: ids(seis), alvo: 'alvo' }]);
    expect(doHomem(s, 'a0').ordem).toEqual({ tipo: 'atacar-unidade', alvo: 'alvo', bando: doHomem(s, 'alvo').id });
    s = andar(s, 1, [marchar(ids(seis), 5, 5)]);
    expect(doHomem(s, 'a0')).toMatchObject({ ordem: { tipo: 'marchar' }, lugar: em(5, 5) });
    s = andar(s, 1, [{ type: 'StormAttack', unidades: ids(seis) }]);
    expect(doHomem(s, 'a0').ordem).toEqual({ tipo: 'investir' });
  });

  it('morto o lider, assume o mais perto dele; quem luta entra na memoria, e sai quando morre', () => {
    const tres = [homem('longe', 2, 8), homem('lider', 8, 4), homem('perto', 8, 5)];
    let s = andar(com(base, ...tres), 1, [marchar(['lider', 'longe', 'perto'], 8, 4, { direcao: SUL })]);
    expect(doHomem(s, 'lider').membros[0]).toBe('lider');
    const porId = Object.fromEntries(Object.entries(s.unidades.porId).filter(([id]) => id !== 'lider'));
    s = andar({ ...s, unidades: { porId, ordem: s.unidades.ordem.filter((id) => id !== 'lider') } }, 1);
    expect(doHomem(s, 'perto').membros).toEqual(['perto', 'longe']);
    const perto = s.unidades.porId['perto'] as Unidade;
    s = com(s, { ...soldado('inimigo', 'militia', 1, perto.gx + 1, perto.gy, OESTE), hp: 999 });
    s = andar(s, 12);
    expect(doHomem(s, 'perto').agressores).toEqual(['inimigo']);
    s = andar({ ...s, unidades: { porId: Object.fromEntries(Object.entries(s.unidades.porId).filter(([id]) => id !== 'inimigo')), ordem: s.unidades.ordem.filter((id) => id !== 'inimigo') } }, 1);
    expect(doHomem(s, 'perto').agressores).toBeUndefined();
  });
});

describe('K-COMBATE-GRUPO-PERMANENTE — o soldado novo', () => {
  const raio = gameData.combate.grupo.raioParaJuntar_tiles;
  const parado = (): GameState => andar(com(base, ...fila('a', 3, 8, 4)), 40, [marchar(['a0', 'a1', 'a2'], 8, 4, { direcao: SUL })]);

  it.each<[string, Unidade, boolean]>([
    ['a 5 tiles', homem('novo', 8 + raio, 4), true],
    ['a 6 tiles', homem('novo', 8 + raio + 1, 4), false],
    ['perto, de outra classe', homem('novo', 8, 7, 'bowman'), false],
    ['perto, do outro lado', homem('novo', 8, 11, 'militia', 1), false],
  ])('%s', (_nome, novo, entra) => {
    const s0 = parado();
    expect(Math.max(...['a0', 'a1', 'a2'].map((id) => s0.unidades.porId[id]?.gx ?? 0)), 'o mais a leste do bando (virado para o sul, a direita e o oeste)').toBe(em(8, 0).gx);
    const s = andar(com(s0, novo), 1);
    expect(doHomem(s, 'novo').id === doHomem(s, 'a0').id).toBe(entra);
    expect(defeitos(s)).toEqual([]);
  });

  it('quem entra vai para o lugar dele na fileira, e as colunas acompanham o tamanho', () => {
    let s = parado();
    const colunas: number[] = [];
    for (let i = 3; i < 10; i += 1) {
      s = andar(com(s, homem(`a${String(i)}`, 12, 4)), 60);
      colunas.push(doHomem(s, 'a0').colunas);
    }
    expect(colunas).toEqual([4, 5, 6, 7, 8, 9, 10].map((n) => Math.ceil(Math.sqrt(n))));
    const homens = doHomem(s, 'a0').membros.map((id) => s.unidades.porId[id] as Unidade);
    expect(homens.every((x) => x.fsm === 'ocioso')).toBe(true);
    expect(homens[0], 'o lider nao saiu do lugar').toMatchObject(em(8, 4));
    expect(Math.max(...homens.map((x) => x.gx)) - Math.min(...homens.map((x) => x.gx)) + 1, 'quatro por fileira').toBe(4);
  });

  it('com as fileiras escolhidas a mao, o numero de colunas nao muda', () => {
    let s = andar(parado(), 30, [marchar(['a0', 'a1', 'a2'], 8, 4, { direcao: SUL, colunas: 3 })]);
    s = andar(com(s, homem('b', 9, 6), homem('c', 10, 6), homem('d', 11, 6)), 2);
    expect(doHomem(s, 'd')).toMatchObject({ colunas: 3, colunasFixas: true });
    expect(doHomem(s, 'd').membros).toHaveLength(6);
  });

  it('a tropa nova da IA abre o bando dela, e nao desarruma o que existe', () => {
    const s0 = andar(com(base, ...fila('i', 4, 8, 4, 'militia', 1)), 5);
    const s = andar(com(s0, homem('n0', 9, 6, 'militia', 1), homem('n1', 10, 6, 'militia', 1)), 1);
    expect(doHomem(s, 'i0').membros).toHaveLength(4);
    expect([...doHomem(s, 'n0').membros].sort()).toEqual(['n0', 'n1']);
    expect(s.unidades.porId['n0']).toMatchObject({ fsm: 'ocioso', ...em(9, 6) });
  });

  it('formado no quartel, entra no bando que espera na porta', () => {
    const molde = completarObra({ lado: LADO_DO_JOGADOR, id: 'q', tipo: 'barracks', ...em(12, 2), estado: 'obra', hp: 600, obra: { faltam: {}, nivelamento: 0 } }, gameData);
    const quartel: PredioCompleto = { ...molde, recrutas: 2, estoque: { ...molde.estoque, entrada: { ...molde.estoque.entrada, hand_axe: 2 } } };
    let s: GameState = com(base, ...fila('a', 3, 12, 8));
    s = { ...s, predios: { porId: { ...s.predios.porId, q: quartel }, ordem: [...s.predios.ordem, 'q'] } };
    s = andar(s, 5);
    s = step(s, [{ type: 'TrainSoldier', predio: 'q', tipo: 'militia' }], gameData);
    expect(eventosDe(s.events, 'command-rejected')).toEqual([]);
    expect(bandos(s)).toHaveLength(1);
    expect(doHomem(s, 'a0').membros).toHaveLength(4);
    expect(doHomem(s, 'a0').lugar).toEqual({ gx: s.unidades.porId['a0']?.gx, gy: s.unidades.porId['a0']?.gy });
  });
});

describe('K-COMBATE-GRUPO-PERMANENTE — salvar, gravar e o save antigo', () => {
  const tropa = [...fila('a', 9, 1, 2), ...fila('b', 5, 1, 5, 'bowman'), ...fila('x', 9, 24, 2, 'militia', 1)];
  const inicio = com(base, ...tropa);
  const ordens = (t: number): readonly Command[] => {
    if (t === 1) return [{ type: 'AttackUnit', unidades: ids(tropa.filter((x) => x.lado === 0)), alvo: 'x0' }];
    if (t === 20) return [marchar(['a0', 'a1', 'a2'], 12, 9)];
    return [];
  };

  it('carregar em qualquer ponto da batalha nao muda o hash, e a gravacao repete a partida', () => {
    const jogar = (salvarACada: number | null): string[] => {
      let s = inicio;
      const hashes: string[] = [];
      for (let t = 1; t <= 260; t += 1) {
        s = step(s, ordens(t), gameData);
        if (salvarACada !== null && t % salvarACada === 0) {
          const voltou = carregar(salvar(s));
          expect(hashDoEstado(voltou)).toBe(hashDoEstado(s));
          s = voltou;
        }
        if (t % 20 === 0) hashes.push(hashDoEstado(s));
      }
      return hashes;
    };
    const direto = jogar(null);
    expect(jogar(37)).toEqual(direto);
    const gravador = criarGravador(inicio);
    for (let t = 1; t <= 260; t += 1) gravador.registrar(inicio.tick + t, ordens(t));
    const repetida: string[] = [];
    reproduzir(gravador.gravacao(), { ateTick: inicio.tick + 260, aCadaTicks: 20, aoCheckpoint: (_t, h) => repetida.push(h) });
    expect(repetida).toEqual(direto);
  });

  it('o save da versao anterior ganha os bandos ao carregar, por classe e proximidade, sempre iguais', () => {
    const longe = fila('z', 2, 14, 10);
    const { grupos: _g, ...semBandos } = andar(com(inicio, ...longe), 1);
    void _g;
    const antigo = JSON.parse(salvar(semBandos)) as { versao: number };
    expect(antigo.versao).toBe(VERSAO_DO_SAVE);
    const texto = JSON.stringify({ ...antigo, versao: VERSAO_DO_SAVE - 1 });
    const s = carregar(texto);
    expect(defeitos(s)).toEqual([]);
    expect(bandos(s).map((g) => [g.classe, g.lado, g.membros.length])).toEqual([['corpoACorpo', 0, 9], ['distancia', 0, 5], ['corpoACorpo', 1, 9], ['corpoACorpo', 0, 2]]);
    expect(hashDoEstado(carregar(texto))).toBe(hashDoEstado(s));
    expect(s.unidades).toEqual(semBandos.unidades);
  });

  it('ninguem ganha lugar onde nao se chega: a clareira fechada no meio da mata fica de fora', () => {
    const { largura, altura } = gameData.mapa;
    const vila = em(0, 0);
    // as clareiras do mapa: chao que se pisa e a que nao se chega, com chao alcancavel a um tile de distancia da mata
    const clareiras: { clareira: { gx: number; gy: number }; perto: { gx: number; gy: number } }[] = [];
    for (let gy = 4; gy < altura - 4; gy += 1) {
      for (let gx = 4; gx < largura - 4; gx += 1) {
        if (!tileAndavel(base, { gx, gy }, 'livre', gameData) || alcancavelAPe(base, vila, { gx, gy })) continue;
        const perto = [-2, 0, 2].flatMap((dy) => [-2, 0, 2].map((dx) => ({ gx: gx + dx, gy: gy + dy }))).find((t) => alcancavelAPe(base, vila, t));
        if (perto !== undefined) clareiras.push({ clareira: { gx, gy }, perto });
      }
    }
    expect(clareiras.length, 'o caso existe no mapa').toBeGreaterThan(0);
    for (const { perto } of clareiras) {
      const tiles = tilesDaFormacao(base, perto, 12, SUL, 4, gameData, undefined, vila);
      expect(tiles.every((t) => alcancavelAPe(base, vila, t))).toBe(true);
      expect(new Set(tiles.map((t) => `${t.gx},${t.gy}`)).size).toBe(12);
    }
    const nove = fila('c', 9, 1, 1);
    let s = andar(com(base, ...nove), 1, [{ type: 'MoveUnits', unidades: ids(nove), destino: clareiras[0]?.perto as { gx: number; gy: number } }]);
    for (let t = 0; t < 3000 && bandos(s).some((g) => g.ordem !== undefined); t += 1) s = step(s, [], gameData);
    const destino = clareiras[0]?.perto as { gx: number; gy: number };
    expect(Math.max(...ids(nove).map((id) => Math.hypot((s.unidades.porId[id]?.gx ?? 0) - destino.gx, (s.unidades.porId[id]?.gy ?? 0) - destino.gy)))).toBeLessThan(8);
  });
});
