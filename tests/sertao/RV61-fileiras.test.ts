import { expect, it } from 'vitest';
import { step } from '../../src/sim/tick';
import { campoAberto, campoVazio, com, soldado, LESTE } from '../helpers/campo-de-batalha';
import { abrirTela } from './apoio';

it('RV61 • abre as duas linhas dentro das células e preserva as posições da simulação', () => {
  const campo = campoVazio();
  const { gx, gy } = campoAberto(campo, 20, 14);
  const tropas = ['militia', 'militia', 'lance_carrier', 'bowman'].map((tipo, i) =>
    soldado('u' + String(i), tipo, 0, gx + 3 + i % 2, gy + 4 + Math.floor(i / 2), LESTE));
  const tela = abrirTela(0, gx + 4, gy + 4);
  const estado = step(com(campo, ...tropas), []);
  const grupos = estado.grupos!;
  const membros = tropas.map(u => u.id);
  const antes = structuredClone(estado.unidades);
  tela.passo({ ...estado, grupos: { ...grupos, lista: [{ ...grupos.lista[0]!, membros }] } });
  const corpos = membros.map(id => tela.mundo.gente.vivos.get(id)!);
  for (const c of corpos) {
    expect(Math.hypot(c.dx1, c.dz1)).toBeLessThan(0.4);
    expect([c.dx0, c.dz0]).toEqual([c.dx1, c.dz1]);
  }
  expect(corpos[1]!.dx1).toBeGreaterThan(corpos[0]!.dx1);
  expect(corpos[2]!.dz1 - corpos[0]!.dz1).toBeGreaterThan(0.3);
  expect(estado.unidades).toEqual(antes);
});
