// K-TELA-RETRATO-DO-BANDO — a tropa e as casas dos paineis tem a cor do bando de quem joga.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gameData } from '../../src/sim/data';
import { iconeDoPredio, retratosDaTropa } from '../../src/three/sertao/interface/icones';

const LADOS = [0, 1, 2, 3];
const recursos = (JSON.parse(readFileSync('public/sertao-novo/manifesto.json', 'utf8')) as { recursos: readonly { grupo: string; nome: string; sha256: string }[] }).recursos;
const imagem = (grupo: string, nome: string): string | undefined => recursos.find((r) => r.grupo === grupo && r.nome === nome)?.sha256;
const unidades = [...gameData.unidades.civis.tipos, ...gameData.unidades.militares.tipos, ...gameData.unidades.mercenarios.tipos].map((u) => u.id);
const predios = gameData.predios.map((p) => p.id);

describe('K-TELA-RETRATO-DO-BANDO', () => {
  it('as 29 unidades e os 30 predios tem uma imagem por bando, e as quatro sao diferentes', () => {
    for (const [grupo, ids] of [['retratos', unidades], ['icones-predios', predios]] as const) {
      for (const id of ids) expect(new Set(LADOS.map((l) => imagem(grupo, `${id}-${l}`)).filter((h) => h !== undefined)).size, `${grupo}/${id}`).toBe(4);
    }
    expect([unidades.length, predios.length]).toEqual([29, 30]);
  });

  it.each(LADOS)('o painel do lado %i recebe so as imagens dele', (lado) => {
    const tropa = Object.entries(retratosDaTropa(lado));
    expect(tropa).toHaveLength(29);
    for (const [chave, url] of tropa) expect(url).toContain(`/${/units\/(.+)\/parado/.exec(chave)![1]!}-${lado}.`);
    for (const id of predios) expect(iconeDoPredio(lado)(id)).toContain(`/${id}-${lado}.`);
  });
});
