/**
 * C-TELA-03 — a caixa pega a tropa inteira (plano em
 * docs/planos/2026-09-29-C-TELA-03-selecao-de-grupo.md). A mao comeca a caixa EM CIMA do
 * soldado da ponta; exigir o centro deixava de fora a fileira dele (15 de 18, medido no
 * roteiro). Agora vale o quadrado desenhado, o mesmo do clique.
 */
import { describe, expect, it } from 'vitest';

import { GESTOS } from '../src/input/atalhos';

import tema from '../data/theme-sertao.json';

describe('C-TELA-03 — a caixa pega a tropa de 18', () => {

  it('a ajuda (H) conta a caixa e o botao direito, com texto do tema', () => {
    const tropaNaAjuda = GESTOS.filter((g) => g.grupo === 'tropa').map((g) => g.id);
    expect(tropaNaAjuda).toEqual(['selecionar-tropa', 'ordenar-tropa']);
    const gestos = tema.ajuda.gestos as Record<string, string>;
    expect(gestos['selecionar-tropa']).toMatch(/arrastando/);
    expect(gestos['ordenar-tropa']).toMatch(/direito/);
  });
});
