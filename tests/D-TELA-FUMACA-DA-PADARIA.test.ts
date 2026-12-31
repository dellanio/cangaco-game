import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import type { GameState } from '../src/sim/state';
import { ehEntradaDePredio, type Manifesto } from '../src/tela/manifesto';
import { dadosDoTrabalho } from '../src/tela/predios';
import { quadroDaFumaca } from '../src/tela/trabalho';

const manifesto = JSON.parse(readFileSync('assets/manifest.json', 'utf8')) as Manifesto;

describe('D-TELA-FUMACA-DA-PADARIA', () => {

  it('declara a chamine da bakery e usa o predicado existente', () => {
    const dados = dadosDoTrabalho(manifesto);
    // A arte dos 17 predios (PR #2, 2026-10-02) trouxe chamines medidas em outros predios; o
    // escopo deste item era a padaria, e nao "so a padaria". Toda chamine declarada chega aos
    // dados do render com o mesmo ponto do manifesto, e a da padaria continua a medida aqui.
    const comChamine = manifesto.assets.filter(ehEntradaDePredio).filter((a) => a.ancoras?.trabalho?.fumaca !== undefined);
    expect(comChamine.map((a) => a.id)).toContain('bakery');
    for (const a of comChamine) expect(dados.ancoras[a.id]?.trabalho?.fumaca, a.id).toEqual(a.ancoras?.trabalho?.fumaca);
    expect(dados.ancoras['bakery']?.trabalho?.fumaca).toEqual([147 / 192, 18 / 192]);
    const jogo = (JSON.parse(readFileSync('saves/teste-operador-vila-pronta.txt', 'utf8')) as { estado: GameState }).estado;
    const p = jogo.predios.porId['padaria'];
    const u = jogo.unidades.porId['forneiro'];
    if (p?.estado !== 'completo' || u === undefined || p.producao === null) throw new Error('save sem padaria e forneiro');
    const ativo = { ...p, producao: { ...p.producao, progresso: 1 } };
    const ocupante = { ...u, fsm: 'trabalhando' };
    expect(quadroDaFumaca(ativo, ocupante, 1, dados)).not.toBeNull();
    for (const parado of [{ ...ativo, pausado: true }, { ...ativo, ocupante: null }, { ...ativo, producao: null },
      { ...ativo, producao: { ...ativo.producao, progresso: -1 } }]) {
      expect(quadroDaFumaca(parado, ocupante, 1, dados)).toBeNull();
    }
    expect(quadroDaFumaca(ativo, { ...ocupante, fsm: 'esperando_insumo' }, 1, dados)).toBeNull();
  });
});
