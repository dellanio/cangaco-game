// O chao de cada mapa sai da geografia dele, e a celula que se ve e a celula em que se clica, em todo mapa do jogo.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gameData } from '../../src/sim/data';
import type { GameData } from '../../src/sim/data/types';
import { dadosDaFase } from '../../src/sim/fase';
import { ehTransponivel, terrenoIndexado, tipoDoTile } from '../../src/sim/mapa';
import { dadosDaSala, MAPAS_DE_SALA } from '../../src/sim/mapas-de-sala';
import { terrenoDeRender } from '../../src/render/mapa';
import { criarAlturas, POR_CELULA, RECUO_DA_AGUA } from '../../src/three/sertao/mundo/alturas';
import type { Alturas } from '../../src/three/sertao/mundo/alturas';
import { chaoSob, PX_POR_CELULA, projetar } from '../../src/three/sertao/visao/camera';
import { umaVez } from '../helpers/uma-vez';

const tipos: readonly string[] = terrenoDeRender.tipos;
const codigoDe = (t: string): number => tipos.indexOf(t);
function chaoDe(dados: GameData, id = dados.mapa.id): { alturas: Alturas; codigos: Uint8Array } {
  const { largura, altura } = dados.mapa;
  const codigos = new Uint8Array(largura * altura);
  for (let z = 0; z < altura; z += 1) for (let x = 0; x < largura; x += 1) codigos[z * largura + x] = codigoDe(tipoDoTile(x, z, dados) ?? 'terra');
  return { alturas: criarAlturas(id, codigos, largura, altura, codigoDe), codigos };
}
const fases = readdirSync('data/campanha').filter((f) => /^fase-\d\d-.*\.json$/.test(f)).map((f) => (JSON.parse(readFileSync(`data/campanha/${f}`, 'utf8')) as { id: string }).id);
const mapas: readonly (readonly [string, GameData])[] = [['jogo livre', gameData], ...fases.map((id) => [id, dadosDaFase(id)] as const), ...MAPAS_DE_SALA.map((m) => [m.id, dadosDaSala(m.id)] as const)];

/** Cada mapa com lotes aplainados, feito uma vez: o chao muda, e o clique tem de acompanhar. Os tres zooms so o leem. */
const comLotes = new Map(mapas.map(([nome, dados]) => [nome, umaVez(() => {
  const { alturas } = chaoDe(dados);
  alturas.aplainar([20, 50, 80, 110].flatMap((x) => [24, 60, 96].map((z) => ({ x0: x, z0: z, x1: x + 3, z1: z + 3 }))));
  return alturas;
})] as const));
const zooms = [PX_POR_CELULA.max, PX_POR_CELULA.inicial, PX_POR_CELULA.min];
const mapasPorZoom = mapas.flatMap(([nome, dados]) => zooms.map((px) => [nome, px, dados] as const));

describe('K-TERRENO-MUNDO-DE-DEZ-MAPAS', () => {
  it('sao os dez mapas da campanha, o jogo livre e as salas', () => {
    expect(fases).toHaveLength(10);
    expect(new Set(mapas.map(([, d]) => d.mapa.id)).size).toBe(fases.length + 1 + MAPAS_DE_SALA.length);
    expect(terrenoIndexado(gameData)).toBeDefined();
  });

  it('o mesmo mapa da sempre o mesmo relevo; outro id, outro relevo', () => {
    const [a, b, c] = [chaoDe(gameData), chaoDe(gameData), chaoDe(gameData, 'outro')];
    expect(b.alturas.textura.image.data).toEqual(a.alturas.textura.image.data);
    expect(c.alturas.textura.image.data).not.toEqual(a.alturas.textura.image.data);
  });

  it.each(mapas)('%s: agua embaixo, chao de andar manso e relevo de verdade', (_nome, dados) => {
    const { alturas, codigos } = chaoDe(dados);
    const { largura, altura } = dados.mapa;
    const de = (x: number, z: number): string => tipos[codigos[z * largura + x]!]!;
    const afogadas: string[] = []; const degraus: string[] = [];
    for (let z = 1; z < altura - 1; z += 1) for (let x = 1; x < largura - 1; x += 1) {
      if (!ehTransponivel(x, z, dados)) continue;
      const nivel = alturas.nivelDaAgua[(z * POR_CELULA + 1) * alturas.nx + x * POR_CELULA + 1]!;
      if (!Number.isNaN(nivel) && alturas.em(x + 0.5, z + 0.5) < nivel - RECUO_DA_AGUA) afogadas.push(`${String(x)},${String(z)}`);
      // a celula colada na serra sobe com ela
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => ['montanha', 'agua'].includes(de(x + dx!, z + dz!)))) continue;
      const h = [alturas.em(x, z), alturas.em(x + 1, z), alturas.em(x, z + 1), alturas.em(x + 1, z + 1)];
      if (Math.max(...h) - Math.min(...h) > 0.6) degraus.push(`${String(x)},${String(z)}`);
    }
    expect(afogadas).toEqual([]);
    expect(degraus).toEqual([]);
    expect(alturas.faixa.max - alturas.faixa.min).toBeGreaterThan(0.6);
  });

  it.each(mapasPorZoom)('%s a %i px: celula, tela e a mesma celula, no centro e perto dos cantos', (nome, pxPorCelula, dados) => {
    const alturas = comLotes.get(nome)!();
    const { largura, altura } = dados.mapa;
    const erradas: string[] = [];
    const vista = { x: largura / 2, z: altura / 2, pxPorCelula, inclinacao: 52, largura: 1920, altura: 1080 };
    for (let gz = 1; gz < altura - 1; gz += 1) for (let gx = 1 + (gz % 2); gx < largura - 1; gx += 2) {
      if (!ehTransponivel(gx, gz, dados)) continue;
      for (const [u, w] of [[0.5, 0.5], [0.08, 0.08], [0.92, 0.08], [0.08, 0.92], [0.92, 0.92]] as const) {
        const [x, z] = [gx + u, gz + w];
        const p = chaoSob(vista, projetar(vista, x, alturas.em(x, z), z), alturas.em, alturas.faixa);
        if (Math.floor(p.x) !== gx || Math.floor(p.z) !== gz) erradas.push(`${String(gx)},${String(gz)} a ${String(pxPorCelula)} px: ${p.x.toFixed(2)},${p.z.toFixed(2)}`);
      }
    }
    expect(erradas).toEqual([]);
  });
});
