/**
 * J-TERRENO-MAPAS-PARA-QUATRO (M6). Aceite 1: a conferencia de equilibrio por tabela — os recursos em volta de cada inicio, dentro
 * da tolerancia (`data/multiplayer.json: equilibrio`) da media dos inicios do mapa. Mais: o arquivo e o que a semente emite
 * (determinismo do gerador), cada mapa declara `maxJogadores` e uma vila por jogador, e a partida de cada mapa nasce inteira
 * (as vilas completas e iguais, a IA so onde a vaga e de IA). O aceite 2 (roteiro com o saguao de 4 vagas e a captura do mapa
 * inteiro) e `tools/shots/J-TERRENO-MAPAS-PARA-QUATRO.js`.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import multiplayer from '../data/multiplayer.json';
import { criarPartidaEmRede } from '../src/sim/cenario';
import type { LadoDaPartidaEmRede } from '../src/sim/cenario';
import { gameData } from '../src/sim/data';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { dadosDaSala, MAPAS_DE_SALA } from '../src/sim/mapas-de-sala';
import type { MapaDeSala } from '../src/sim/mapas-de-sala';
import { step } from '../src/sim/tick';
import { escreverSala, IDS_DAS_SALAS, PASTA_DAS_SALAS, salaGerada } from '../tools/gerar-mapas-de-sala.mjs';
import { gravarEvidencia } from './helpers/evidence';

const { raioTiles: RAIO, tolerancia: TOLERANCIA } = multiplayer.equilibrio;

interface Medidas { readonly pedra: number; readonly arvore: number; readonly peixe: number; readonly agua: number; readonly chao: number }

/** O que ha em volta de um inicio, num raio fixo: os recursos e o chao (grama para o roçado, agua). */
function medir(sala: MapaDeSala, gx: number, gy: number): Medidas {
  const dentro = (x: number, y: number): boolean => Math.hypot(x - gx, y - gy) <= RAIO;
  const contar = (tipo: string): number => (sala.mapa.recursos[tipo] ?? []).filter(([x, y]) => dentro(x, y)).length;
  let agua = 0;
  let chao = 0;
  sala.mapa.linhas.forEach((linha, y) => {
    for (let x = 0; x < linha.length; x += 1) {
      if (!dentro(x, y)) continue;
      if (linha[x] === 'w') agua += 1;
      if (linha[x] === 'g') chao += 1;
    }
  });
  return { pedra: contar('rock'), arvore: contar('tree'), peixe: contar('fish'), agua, chao };
}

const lados = (sala: MapaDeSala, humanos: readonly number[]): LadoDaPartidaEmRede[] =>
  sala.inicios.map((i) => (humanos.includes(i.lado)
    ? { lado: i.lado, tipo: 'humano', nome: `H${i.lado}`, faccao: 'sertao' }
    : { lado: i.lado, tipo: 'ia', dificuldade: 'normal', nome: `IA${i.lado}`, faccao: 'sertao' }));

describe('J-TERRENO-MAPAS-PARA-QUATRO — os arquivos', () => {
  it('ha pelo menos dois mapas, para 3 e 4 jogadores, cada um com uma vila por jogador', () => {
    expect(MAPAS_DE_SALA.length).toBeGreaterThanOrEqual(2);
    expect(MAPAS_DE_SALA.map((m) => m.maxJogadores).sort()).toEqual([3, 4]);
    for (const m of MAPAS_DE_SALA) {
      expect(m.inicios).toHaveLength(m.maxJogadores);
      expect(m.inicios.map((i) => i.lado).sort()).toEqual(Array.from({ length: m.maxJogadores }, (_, k) => k));
      for (const i of m.inicios) {
        expect(i.gx).toBeGreaterThan(0);
        expect(i.gy).toBeGreaterThan(0);
        expect(i.gx).toBeLessThan(m.mapa.largura);
        expect(i.gy).toBeLessThan(m.mapa.altura);
      }
    }
  });

  it('cada arquivo e o que o gerador emite hoje (determinismo)', () => {
    for (const id of IDS_DAS_SALAS) {
      const emitido = escreverSala(salaGerada(id));
      expect(readFileSync(path.join(PASTA_DAS_SALAS, `${id}.json`), 'utf8').replace(/\r\n/g, '\n')).toBe(emitido);
    }
  });
});

describe('J-TERRENO-MAPAS-PARA-QUATRO — aceite 1: a conferencia de equilibrio', () => {
  for (const sala of MAPAS_DE_SALA) {
    it(`${sala.id}: pedra, arvore, peixe, agua e chao de cada inicio ficam a ${TOLERANCIA * 100}% da media`, () => {
      const medidas = sala.inicios.map((i) => ({ lado: i.lado, ...medir(sala, i.gx, i.gy) }));
      const chaves: Array<keyof Medidas> = ['pedra', 'arvore', 'peixe', 'agua', 'chao'];
      const resumo: Record<string, { media: number; porLado: number[] }> = {};
      for (const k of chaves) {
        const valores = medidas.map((m) => m[k]);
        const media = valores.reduce((a, b) => a + b, 0) / valores.length;
        expect(media, `${sala.id}: ${k} nunca pode ser zero em volta dos inicios`).toBeGreaterThan(0);
        for (const v of valores) expect(Math.abs(v - media) / media, `${sala.id}: ${k} ${valores.join('/')}`).toBeLessThanOrEqual(TOLERANCIA);
        resumo[k] = { media, porLado: valores };
      }
      gravarEvidencia(`J-TERRENO-MAPAS-PARA-QUATRO-${sala.id}`, { raio: RAIO, tolerancia: TOLERANCIA, resumo });
    });
  }

  it('a conferencia ACUSA um mapa torto (o carimbo de um inicio sem o lajedo reprova)', () => {
    const sala = MAPAS_DE_SALA[0] as MapaDeSala;
    const i0 = sala.inicios[0] as MapaDeSala['inicios'][number];
    const semPedra: MapaDeSala = {
      ...sala,
      mapa: { ...sala.mapa, recursos: { ...sala.mapa.recursos, rock: (sala.mapa.recursos['rock'] ?? []).filter(([x, y]) => Math.hypot(x - i0.gx, y - i0.gy) > RAIO) } },
    };
    const antes = medir(sala, i0.gx, i0.gy).pedra;
    const depois = medir(semPedra, i0.gx, i0.gy).pedra;
    expect(antes).toBeGreaterThan(0);
    expect(depois).toBe(0);
    const media = sala.inicios.map((i) => medir(semPedra, i.gx, i.gy).pedra).reduce((a, b) => a + b, 0) / sala.inicios.length;
    expect(Math.abs(depois - media) / media).toBeGreaterThan(TOLERANCIA);
  });
});

describe('J-TERRENO-MAPAS-PARA-QUATRO — a partida de cada mapa', () => {
  for (const sala of MAPAS_DE_SALA) {
    const dados = dadosDaSala(sala.id);
    it(`${sala.id}: nasce inteira, com uma vila igual por lado, e e pura (mesma entrada, mesmo hash)`, () => {
      const humanos = [0];
      const a = criarPartidaEmRede(sala.id, 7, lados(sala, humanos), dados);
      const b = criarPartidaEmRede(sala.id, 7, lados(sala, humanos), dados);
      expect(hashDoEstado(a)).toBe(hashDoEstado(b));
      expect(a.ladosHumanos).toEqual([0]);
      expect(Object.keys(a.ia ?? {}).sort()).toEqual(sala.inicios.filter((i) => i.lado !== 0).map((i) => String(i.lado)).sort());
      const porLado = sala.inicios.map((i) => ({
        predios: a.predios.ordem.filter((id) => a.predios.porId[id]?.lado === i.lado).length,
        unidades: a.unidades.ordem.filter((id) => a.unidades.porId[id]?.lado === i.lado).length,
      }));
      for (const p of porLado) expect(p).toEqual(porLado[0]);
      expect(porLado[0]?.predios).toBe(gameData.escaramuca.predios.length);
      expect(a.pazAteTick).toBeGreaterThan(0);
      // a estrada de uma vila que nao e a do lado 0 ja nasce com dono
      expect(Object.keys(a.donoDoTile ?? {}).length).toBeGreaterThan(0);
    });

    it(`${sala.id}: todos humanos tambem nasce (sem IA) e roda alguns ticks sem lancar`, () => {
      let e = criarPartidaEmRede(sala.id, 7, lados(sala, sala.inicios.map((i) => i.lado)), dados);
      expect(e.ia).toBeUndefined();
      expect(e.ladosHumanos).toEqual(sala.inicios.map((i) => i.lado));
      for (let t = 0; t < 120; t += 1) e = step(e, [], dados);
      expect(e.tick).toBe(120);
    });
  }

  it('todas as vilas de IA (a medida de tick) nasce sem lado humano, e cada lado tem a defesa em posicao', () => {
    const sala = MAPAS_DE_SALA.find((m) => m.maxJogadores === 4) as MapaDeSala;
    const e = criarPartidaEmRede(sala.id, 7, lados(sala, []), dadosDaSala(sala.id));
    expect(e.ladosHumanos).toEqual([]);
    expect(Object.keys(e.ia ?? {}).sort()).toEqual(['0', '1', '2', '3']);
    for (const l of ['0', '1', '2', '3']) expect(e.ia?.[l]?.posicoes.length).toBeGreaterThan(0);
  });

  it('recusa mapa desconhecido, lado sem vila no mapa e gente demais', () => {
    const sala = MAPAS_DE_SALA.find((m) => m.maxJogadores === 3) as MapaDeSala;
    const dados = dadosDaSala(sala.id);
    expect(() => criarPartidaEmRede(sala.id, 7, lados(sala, [0]).concat([{ lado: 3, tipo: 'ia', nome: 'x', faccao: 's' }]), dados)).toThrow(/lado 3|leva de/);
    expect(() => criarPartidaEmRede(sala.id, 7, lados(sala, [0]), gameData)).toThrow(/dados sao do mapa/);
    expect(() => criarPartidaEmRede('nao-existe', 7, lados(sala, [0]), dados)).toThrow(/nao e de escaramuca/);
  });
});
