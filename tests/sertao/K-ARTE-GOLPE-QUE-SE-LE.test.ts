// O golpe se le no zoom de trabalho: tamanho em pontos da tela, forma propria da pancada e do erro, e o anel que nao estoura.
import { describe, expect, it } from 'vitest';
import type { ComandoComLado } from '../../src/sim/commands';
import type { GameState } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { DO_GOLPE, JEITO } from '../../src/three/sertao/efeitos/particulas';
import { diametroNaTela, forcaEm, MIUDO_ENTRE, RECEITA } from '../../src/three/sertao/efeitos/receitas';
import { MISTURADA, tropasFrenteAFrente } from '../helpers/batalha-ate-o-fim';
import { abrirTela } from './apoio';

const PISO: Readonly<Record<keyof typeof RECEITA, number>> = {
  fumacaDoTiro: 18, clarao: 10, pancada: 14, talho: 14, estocada: 14, pedrada: 10, saidaDoTiro: 10, erro: 12, poeiraDaCarreira: 16, poeiraDaQueda: 18, lasca: 3, fagulha: 3, estilhaco: 3, torrao: 3, cova: 10, contato: 10, poeiraDoGolpe: 10,
};

function mandarTodos(s: GameState): GameState {
  const doLado = (lado: number): string[] => s.unidades.ordem.filter((id) => s.unidades.porId[id]!.lado === lado);
  return step(s, [0, 1].map((lado) => ({ type: 'AttackUnit', unidades: doLado(lado), alvo: doLado(1 - lado)[0]!, lado }) as ComandoComLado));
}

describe('K-ARTE-GOLPE-QUE-SE-LE', () => {
  it.each([44, MIUDO_ENTRE[1]])('a %i pontos por celula, cada resposta do golpe tem o tamanho que se ve', (px) => {
    const lidos = Object.fromEntries(Object.entries(RECEITA).map(([nome, r]) => [nome, diametroNaTela(r, px)]));
    for (const [nome, piso] of Object.entries(PISO)) expect(lidos[nome], nome).toBeGreaterThanOrEqual(piso);
  });

  it('a 22 pontos por celula ficam a fumaca e as poeiras, do mesmo tamanho pedido, e a marca miuda nao se desenha', () => {
    for (const [nome, piso] of Object.entries(PISO)) {
      const r = RECEITA[nome as keyof typeof RECEITA]; const jeito: number = r.jeito; const lido = diametroNaTela(r, 22);
      if (jeito === JEITO.bafo || jeito === JEITO.poeira) expect(lido, nome).toBeGreaterThanOrEqual(piso); else expect(lido, nome).toBe(0);
    }
  });

  it('pancada e erro sao formas diferentes, e as marcas nao tapam a figura', () => {
    expect(RECEITA.pancada.jeito).toBe(JEITO.jato);
    expect(RECEITA.erro.jeito).toBe(JEITO.arco);
    // o furo fica no chao, embaixo dos corpos: nao tapa ninguem
    for (const [nome, r] of Object.entries(RECEITA)) if (r.jeito !== JEITO.cova) {
      if (r.jeito === JEITO.estrela || r.jeito === JEITO.arco || r.jeito === JEITO.jato || r.jeito === JEITO.quebra) expect(r.vida, nome).toBeLessThanOrEqual(0.35);
      else for (let t = 0.35; t < r.vida; t += 0.05) if (r.jeito !== JEITO.lasca && r.jeito !== JEITO.fagulha) expect(forcaEm(r, t / r.vida), `${nome} aos ${t.toFixed(2)} s`).toBeLessThanOrEqual(0.75);
    }
  });

  it('300 em combate a 3x: o pedaco do golpe nunca enche, e tiro, pancada, erro e queda nascem', () => {
    let s = mandarTodos(step(tropasFrenteAFrente(150, MISTURADA), []));
    const meio = s.unidades.ordem.map((id) => s.unidades.porId[id]!);
    const t = abrirTela(0, meio.reduce((n, u) => n + u.gx, 0) / meio.length, meio.reduce((n, u) => n + u.gy, 0) / meio.length);
    t.passo(s);
    let pico = 0;
    for (let i = 0; i < 500; i += 1) {
      s = step(s, []);
      t.passo(s); t.quadro();
      pico = Math.max(pico, t.mundo.efeitos.particulas.vivas(t.mundo.ambiente.uTempo.value).golpe);
    }
    const { contas } = t.mundo.efeitos;
    for (const tipo of ['disparo', 'acerto', 'erro'] as const) expect(contas[tipo], tipo).toBeGreaterThan(20);
    expect(t.mundo.gente.mortos.length + pico).toBeGreaterThan(0);
    expect(pico).toBeGreaterThan(60);
    expect(pico).toBeLessThan(DO_GOLPE);
  }, 60_000);
});
