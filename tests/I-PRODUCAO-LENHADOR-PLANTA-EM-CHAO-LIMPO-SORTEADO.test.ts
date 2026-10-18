// I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO — o lenhador planta juazeiro em chao limpo sorteado ao alcance: nunca
// em agua, rocha, montanha, campo, rua, rocado ou colado a predio e rua; ate o limite de juazeiros; espalhado pelo
// sorteio; deterministico.
import { describe, expect, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { gameData } from '../src/sim/data';
import type { ChaoLimpoDoPlantio } from '../src/sim/data/types';
import { chaoLimpoParaPlantio, tileColhivelAgora, tilesDeColheita } from '../src/sim/recursos';
import { especieNoTile } from '../src/sim/caatinga';
import { tipoDoTile } from '../src/sim/mapa';
import { caixaDoPredio } from '../src/sim/footprint';
import { chaveDeTile, tileDeChave } from '../src/sim/estradas';
import { receitaDoTipo } from '../src/sim/producao';
import { faseNoTick } from '../src/sim/clima';
import { salvar } from '../src/sim/save';
import { step } from '../src/sim/tick';
import type { GameState, PredioCompleto, RecursoNoTile } from '../src/sim/state';
import { LADO_DO_JOGADOR } from '../src/sim/state';
import { cenarioOraculo, comEspacoNaSaida } from './helpers/producao-cenario';
import { pausarW2 } from './helpers/mata-curta';
import { gravarEvidencia } from './helpers/evidence';

const chao = gameData.recursos.tipos.tree!.reposicao!.chaoLimpo as ChaoLimpoDoPlantio;
const colheita = receitaDoTipo('woodcutters', gameData)!.colheita!;

/** o cenario do oraculo com w2 pausado e SEM arvore nenhuma ao alcance de w1: so chao */
function semMata(): GameState {
  const s0 = cenarioOraculo(gameData);
  const w1 = s0.predios.porId.w1 as PredioCompleto;
  const doW1 = new Set(tilesDeColheita(s0, w1, colheita, gameData));
  const recursos: Record<string, RecursoNoTile> = {};
  for (const [k, r] of Object.entries(s0.recursos)) if (!(r.tipo === 'tree' && doW1.has(k))) recursos[k] = r;
  return step({ ...s0, recursos }, [pausarW2], gameData);
}

/** a corrida, com cada muda nova (o `semeadoEm` mudou no tick) conferida contra o chao limpo do estado ANTERIOR */
function correrRegistrando(s0: GameState, ticks: number): { s: GameState; plantados: string[]; ruins: string[] } {
  let s = s0;
  const plantados: string[] = [];
  const ruins: string[] = [];
  for (let t = 0; t < ticks; t++) {
    const antes = s;
    s = comEspacoNaSaida(step(s, [], gameData), 'w1');
    for (const [k, r] of Object.entries(s.recursos)) {
      if (r.tipo !== 'tree' || r.semeadoEm === undefined || antes.recursos[k]?.semeadoEm === r.semeadoEm) continue;
      plantados.push(k);
      const eraToco = antes.recursos[k]?.tipo === 'tree' && antes.recursos[k]?.quantidade === 0;
      if (!eraToco && !chaoLimpoParaPlantio(antes, k, chao, LADO_DO_JOGADOR, gameData)) ruins.push(k);
    }
  }
  return { s, plantados, ruins };
}

describe('I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO', () => {
  it('aceite 1: o chao limpo recusa agua, rocha, montanha, campo, recurso, rua, rocado, predio e a folga; aceita grama e areia livres', () => {
    const s = cenarioOraculo(gameData);
    const vistos = new Map<string, boolean>();
    const fechadoPorPredio = (gx: number, gy: number): boolean => s.predios.ordem.some((id) => {
      const c = caixaDoPredio(s.predios.porId[id]!, gameData);
      return c !== null && gx >= c.x0 - chao.folgaTiles && gx < c.x1 + chao.folgaTiles && gy >= c.y0 - chao.folgaTiles && gy < c.y1 + chao.folgaTiles;
    });
    for (let gy = 0; gy < 128; gy++) for (let gx = 0; gx < 128; gx++) {
      const k = chaveDeTile({ gx, gy });
      const terreno = tipoDoTile(gx, gy, gameData) ?? '';
      const limpo = chaoLimpoParaPlantio(s, k, chao, LADO_DO_JOGADOR, gameData);
      if (limpo) {
        expect(['grama', 'areia'], k).toContain(terreno);
        expect(s.recursos[k], k).toBeUndefined();
        expect(s.estradas[k] === true || s.estradasPlanejadas[k] === true || s.camposPlanejados[k] !== undefined, k).toBe(false);
        expect(fechadoPorPredio(gx, gy), k).toBe(false);
      }
      vistos.set(terreno, (vistos.get(terreno) ?? false) || limpo);
    }
    for (const t of ['agua', 'rocha', 'montanha', 'campoArado']) expect(vistos.get(t) ?? false, t).toBe(false);
    expect(vistos.get('grama') || vistos.get('areia')).toBe(true);
    // rua: o tile dela e o colado nao servem
    const rua = Object.keys(s.estradas)[0]!;
    const { gx, gy } = tileDeChave(rua);
    expect(chaoLimpoParaPlantio(s, rua, chao, LADO_DO_JOGADOR, gameData)).toBe(false);
    expect(chaoLimpoParaPlantio(s, chaveDeTile({ gx: gx + 1, gy }), chao, LADO_DO_JOGADOR, gameData)).toBe(false);
  });

  const corrida = correrRegistrando(semMata(), 12_000);

  it('aceite 2: sem arvore nem toco ao alcance, ele planta em chao limpo, e a muda vira juazeiro adulto cortavel', () => {
    expect(corrida.plantados.length).toBeGreaterThan(3);
    const primeiro = corrida.plantados[0]!;
    const { gx, gy } = tileDeChave(primeiro);
    const r = corrida.s.recursos[primeiro]!;
    expect(especieNoTile(gx, gy, r, gameData)).toBe('presente');
    // adulto e cortavel num tick de inverno depois de crescer
    let t = r.semeadoEm! + gameData.recursos.tipos.tree!.reposicao!.ticksDeCrescer;
    while (faseNoTick(t, gameData)?.id !== 'inverno') t += 50;
    expect(tileColhivelAgora({ ...corrida.s, tick: t }, primeiro, colheita, 1, gameData)).toBe(true);
  });

  it('aceite 3: nenhuma muda cai fora do chao limpo, e os juazeiros ao alcance nao passam do limite', () => {
    expect(corrida.ruins).toEqual([]);
    const w1 = corrida.s.predios.porId.w1 as PredioCompleto;
    const emPe = tilesDeColheita(corrida.s, w1, colheita, gameData).filter((k) => {
      const r = corrida.s.recursos[k]!;
      const { gx, gy } = tileDeChave(k);
      return r.quantidade > 0 && especieNoTile(gx, gy, r, gameData) === 'presente';
    });
    expect(emPe.length).toBeLessThanOrEqual(chao.limiteDeArvoresAoAlcance);
  });

  it('aceite 4: o sorteio espalha: a sequencia plantada nao e a ordem da moldura', () => {
    const ordenada = [...corrida.plantados].sort((a, b) => {
      const ta = tileDeChave(a), tb = tileDeChave(b);
      return ta.gy - tb.gy || ta.gx - tb.gx;
    });
    expect(corrida.plantados).not.toEqual(ordenada);
    gravarEvidencia('I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO', { plantados: corrida.plantados, limite: chao.limiteDeArvoresAoAlcance });
    // o save para o roteiro (aceite 6): a mata nova em volta de w1, com mudas e arvores adultas
    const dir = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output';
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO.save.txt`, salvar(corrida.s, gameData));
    const w1 = corrida.s.predios.porId.w1 as PredioCompleto;
    gravarEvidencia('I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO-w1', { w1: { gx: w1.gx, gy: w1.gy }, plantados: corrida.plantados });
  });

  it('aceite 5: a mesma corrida duas vezes da o mesmo estado', () => {
    expect(salvar(correrRegistrando(semMata(), 3000).s)).toBe(salvar(correrRegistrando(semMata(), 3000).s));
  });
}, 120_000);
