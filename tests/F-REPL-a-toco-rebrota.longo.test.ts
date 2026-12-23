/**
 * F-REPL-a — o toco rebrota (decisao do operador, 2026-09-27). O lenhador replanta
 * ONDE CORTOU, pelo mesmo rodizio do campo: o gatilho e `tree.reposicao` no dado,
 * e nenhum codigo sabe que o predio e lenhador. Tile virgem nao vira mata.
 *
 * A regra nova de codigo e uma so: toco sob estrada (assentada ou no canteiro) nao
 * rebrota (`tilePlantavel`). A sonda da Tarefa 1 mediu o defeito sem ela: a estrada
 * passava por cima do toco, a arvore nascia no meio dela e dois serfs parados na
 * rua ficavam dentro do tronco por milhares de ticks.
 *
 * A mata curta e feita no ESTADO, depois do cenario montado: encurtar no dado
 * (`comJazida`) muda onde a abertura poe o lenhador. `w2` fica pausado pelo
 * comando, para nao dividir os tiles de `w1`.
 */
import { describe, expect, it } from 'vitest';
import { gameData as dadosDoJogo } from '../src/sim/data';
import type { GameData } from '../src/sim/data/types';
import type { Command } from '../src/sim/commands';
import type { GameState } from '../src/sim/state';
import { buscarCaminho } from '../src/sim/pathfinding';
import { tileDeChave } from '../src/sim/estradas';
import { step } from '../src/sim/tick';
import { gravarEvidencia } from './helpers/evidence';
import { umaVez } from './helpers/uma-vez';
import { cenarioOraculo, comEspacoNaSaida } from './helpers/producao-cenario';
import { type Corrida, correr as correrComFinal, mataCurta, semChaoLimpo, semEspecies, semReposicao, tilesDeW1 } from './helpers/mata-curta';

// I-PRODUCAO-LENHADOR-SO-CORTA-JUAZEIRO-VERDE: este arquivo testa a mecanica do corte e do replantio numa mata fixa, e
// nao a especie nem o chao limpo; o `gameData` dele e o do jogo sem as especies da arvore e sem o chao limpo.
const gameData = semChaoLimpo(semEspecies(dadosDoJogo));

const JANELA = 12000;
const RENDIMENTO = gameData.recursos.tipos.tree?.rendimentoPorTile ?? 0;

/** A corrida sem o estado final: e o que vai para a evidencia. */
function correr(inicial: GameState, tiles: readonly string[], dados: GameData): Corrida {
  const { final: _final, ...r } = correrComFinal(inicial, tiles, dados, JANELA);
  return r;
}

/**
 * Anda ate existir um toco ao alcance de `w1`, na mata de 2 tiles: ali o toco aparece
 * cedo. (Ate a D-PRODUCAO-02, na mata inteira o rodizio cortava adulta antes de plantar
 * e nao replantava toco nenhum em 12000 ticks; agora replanta o que acabou de cortar.)
 */
function ateOPrimeiroToco(dados: GameData): { s: GameState; toco: string } {
  const curta = mataCurta(dados, 2);
  const tiles = curta.tiles;
  let s = curta.s;
  for (let i = 0; i < 20000; i += 1) {
    s = comEspacoNaSaida(step(s, [], dados), 'w1');
    const toco = tiles.find((k) => s.recursos[k]?.quantidade === 0);
    if (toco !== undefined) return { s, toco };
  }
  throw new Error('fixture: w1 nunca cortou uma arvore');
}

const SEM_REPOSICAO = semReposicao(gameData);
const TODOS = tilesDeW1(cenarioOraculo(gameData), gameData).length;
const naMata = (dados: GameData, n: number): (() => Corrida) => umaVez(() => {
  const m = mataCurta(dados, n);
  return correr(m.s, m.tiles, dados);
});
/** As cinco corridas do arquivo, cada uma feita uma vez e no caso dela: os aceites e a evidencia so as leem. */
const CORRIDAS = {
  mataDe2: naMata(gameData, 2),
  mataDe2SemReposicao: naMata(SEM_REPOSICAO, 2),
  mataDe1: naMata(gameData, 1),
  mataInteira: naMata(gameData, TODOS),
  mataInteiraSemReposicao: naMata(SEM_REPOSICAO, TODOS),
};
/** O instante do primeiro toco: dele saem a corrida com estrada e a sem estrada. */
const primeiroToco = umaVez(() => ateOPrimeiroToco(gameData));

describe('F-REPL-a — o toco rebrota', () => {
  it.each(['mataDe2', 'mataDe2SemReposicao', 'mataDe1', 'mataInteira', 'mataInteiraSemReposicao'] as const)('a corrida `%s` anda a janela inteira e da tronco', (nome) => {
    expect(CORRIDAS[nome]().troncos).toBeGreaterThan(0);
  }, 10_000);

  it('a mata de 2 tiles da mais que 2 x rendimento, e sem `reposicao` da exatamente isso', () => {
    const agora = mataCurta(gameData, 2);
    expect(agora.tiles).toHaveLength(2);
    const r = CORRIDAS.mataDe2();
    const r0 = CORRIDAS.mataDe2SemReposicao();
    const teto = agora.tiles.length * RENDIMENTO;
    // prova de que acusa, na mesma corrida: sem reposicao a mata acaba no teto
    expect(r0.troncos).toBe(teto);
    expect(r0.replantios).toBe(0);
    expect(r0.depois).toBe(0);
    // com reposicao: passou do teto. D-PRODUCAO-02: o toco e replantado assim que esgota
    // (`replantaOQueCortou`), e a mata de 2 tiles nunca fica sem adulta na janela — era
    // "acabou a adulta, e mesmo assim veio tronco depois", com a volta inteira de cortes
    expect(r.semAdulta).toBeNull();
    expect(r.troncos).toBeGreaterThan(teto);
    expect(r.replantios).toBeGreaterThan(0);
    expect(r.dentroDaArvore).toBe(0);
    // `timeout` NAO e assercao de tempo (§8): existe para o caso travar. Medido: 2,1 / 2,1 s
    // isolado (2026-09-29); o limite e ~5x.
  }, 10_000);

  it('toco sob estrada nao rebrota, e ninguem fica dentro de arvore', () => {
    const { s: s0, toco } = primeiroToco();
    const estrada: Command = { type: 'PlaceRoad', tiles: [tileDeChave(toco)] };
    let comEstrada = step(s0, [estrada], gameData);
    expect(comEstrada.estradasPlanejadas[toco]).toBe(true);
    let assentou = false;
    let dentro = 0;
    for (let i = 0; i < JANELA; i += 1) {
      comEstrada = comEspacoNaSaida(step(comEstrada, [], gameData), 'w1');
      if (comEstrada.estradas[toco] === true) assentou = true;
      expect(comEstrada.recursos[toco]?.quantidade).toBe(0);
      for (const u of Object.values(comEstrada.unidades.porId)) {
        const r = comEstrada.recursos[`${u.gx},${u.gy}`];
        if (r !== undefined && r.tipo === 'tree' && r.quantidade > 0) dentro += 1;
      }
    }
    expect(assentou).toBe(true);
    expect(dentro).toBe(0);
    // `timeout` NAO e assercao de tempo (§8): existe para o caso travar. O limite e o de quando
    // este caso e o de baixo eram um so (3,0 / 2,7 s isolado, 2026-09-29).
  }, 15_000);

  it('o mesmo toco, sem estrada, rebrota', () => {
    const { s: s0, toco } = primeiroToco();
    let semEstrada = s0;
    let rebrotouSemEstrada = false;
    for (let i = 0; i < JANELA; i += 1) {
      semEstrada = comEspacoNaSaida(step(semEstrada, [], gameData), 'w1');
      if ((semEstrada.recursos[toco]?.quantidade ?? 0) > 0) rebrotouSemEstrada = true;
    }
    expect(rebrotouSemEstrada).toBe(true);
  }, 15_000);

  it('quem estiver dentro de uma arvore que nasceu sai: o A* nao confere o tile de partida', () => {
    const { s } = mataCurta(gameData, 2);
    const arvore = Object.entries(s.recursos).find(([, r]) => r.tipo === 'tree' && r.quantidade > 0);
    if (arvore === undefined) throw new Error('fixture');
    const de = tileDeChave(arvore[0]);
    const vizinhos = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ gx: de.gx + (dx ?? 0), gy: de.gy + (dy ?? 0) }));
    const fora = buscarCaminho(s, de, vizinhos, 'livre', gameData);
    expect(fora).not.toBeNull();
  });

  it('evidencia: mata curta, e a razao N:1 do lenhador (numero da corrida, nao aceite)', () => {
    const r2 = CORRIDAS.mataDe2();
    const r1 = CORRIDAS.mataDe1();
    const rN = CORRIDAS.mataInteira();
    const rN0 = CORRIDAS.mataInteiraSemReposicao();
    const tree = gameData.recursos.tipos.tree?.reposicao;
    expect(rN.troncos).toBeGreaterThan(0);
    gravarEvidencia('F-REPL-a', {
      _doc: 'F-REPL-a — o toco rebrota. w1 do cenarioOraculo, w2 pausado, gaveta esvaziada. Numeros da corrida; o aceite e o teste de cima. A razao N:1 NAO e aceite: o total nao gira (operador, 2026-09-27).',
      janela: JANELA,
      reposicao: { ticksDeSemear: tree?.ticksDeSemear, ticksDeCrescer: tree?.ticksDeCrescer },
      mataDe2: r2,
      razaoN1: {
        tilesAoAlcance: TODOS,
        muitos: rN.troncos, um: r1.troncos, razao: r1.troncos === 0 ? null : rN.troncos / r1.troncos,
      },
      mataInteiraSemReposicao: rN0,
      mataInteiraComReposicao: rN,
    });
    // `timeout` NAO e assercao de tempo (§8): existe para o caso travar. Medido: 5,3 / 4,9 s
    // isolado (2026-09-29); o limite e ~5x.
  }, 25_000);
});
