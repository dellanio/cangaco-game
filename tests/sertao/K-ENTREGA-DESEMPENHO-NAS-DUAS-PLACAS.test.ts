/**
 * K-ENTREGA-DESEMPENHO-NAS-DUAS-PLACAS — o orcamento do quadro denso, contado em triangulos (aceite 6). Aceite no BUILD_PLAN.md
 * (Fase K, bloco B8). O tempo do quadro e medido no build (tools/sertao/desempenho.mjs); aqui fica a conta que nao depende da maquina.
 */
import type { Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import type { GameState, Unidade } from '../../src/sim/state';
import type { LoteUnico } from '../../src/three/sertao/materia/lote-unico';
import { MULTIDAO, ehMultidao } from '../../src/three/sertao/nucleo/detalhe';
import { campoAberto, campoVazio, com, soldado } from '../helpers/campo-de-batalha';
import { abrirTela } from './apoio';
import type { Tela } from './apoio';

const LARGO = 40; const ALTO = 25;
const TIPOS = ['militia', 'axe_fighter', 'sword_fighter', 'bowman', 'crossbowman', 'lance_carrier', 'pikeman', 'scout', 'knight'];
/** `quantos` soldados num campo aberto, de todas as armas, dos dois bandos, com a camera no meio deles. */
const tropa = (quantos: number): Tela => {
  const vazio = campoVazio(); const c = campoAberto(vazio, LARGO, ALTO);
  const gente: Unidade[] = [];
  for (let i = 0; i < quantos; i += 1) gente.push(soldado(`t${String(i)}`, TIPOS[i % TIPOS.length] as string, i % 2, c.gx + (i % LARGO), c.gy + Math.floor(i / LARGO)));
  const s: GameState = com(vazio, ...gente);
  const t = abrirTela(0, c.gx + LARGO / 2, c.gy + Math.ceil(quantos / LARGO) / 2, 44);
  t.passo(s); t.quadro(); t.quadro();
  return t;
};
const conta = (t: Tela): { total: number; gente: number; copias: number; nivel: number } => {
  let total = 0;
  t.cena.traverse((o) => { const l = (o as Mesh).userData['lote'] as LoteUnico | undefined; if (l !== undefined) total += l.fatias.triangulos + l.fatias.triangulosDaSombra; });
  const [corpos] = t.mundo.gente.fatias;
  return { total, gente: corpos!.triangulos + corpos!.triangulosDaSombra, copias: t.mundo.gente.vivos.size, nivel: t.mundo.gente.nivel };
};

describe('K-ENTREGA-DESEMPENHO-NAS-DUAS-PLACAS — o quadro denso cabe no orcamento', () => {
  // o chao, a agua e os sinais somam menos de 200 mil: o que sobra do 1,2 milhao e dos lotes
  it.each([[300, 0], [600, 1], [1000, 1]])('%i soldados a vista: nivel %i, cor e sombra somadas abaixo de um milhao', (quantos, nivel) => {
    const c = conta(tropa(quantos));
    expect(c.copias).toBe(quantos);
    expect(c.nivel).toBe(nivel);
    expect(c.gente).toBeGreaterThan(quantos * 300);
    expect(c.total).toBeLessThan(1_000_000);
  });
  it('a multidao tem folga: na beira da conta o detalhe nao fica indo e voltando', () => {
    expect([ehMultidao(MULTIDAO.entra, false), ehMultidao(MULTIDAO.entra + 1, false)]).toEqual([false, true]);
    expect([ehMultidao(MULTIDAO.sai + 1, true), ehMultidao(MULTIDAO.sai, true)]).toEqual([true, false]);
  });
});
