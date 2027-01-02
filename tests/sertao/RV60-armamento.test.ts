import { expect, it } from 'vitest';
import type { InstancedBufferGeometry, Mesh } from 'three';
import { step } from '../../src/sim/tick';
import { MARCA } from '../../src/three/sertao/materia/marcas';
import { campoAberto, campoVazio, com, soldado, LESTE } from '../helpers/campo-de-batalha';
import { abrirTela } from './apoio';

it('RV60 • cada função tem um contorno e só a seleção recebe os sinais', () => {
  const campo = campoVazio();
  const { gx, gy } = campoAberto(campo, 20, 14);
  const tipos = ['militia', 'lance_carrier', 'bowman', 'crossbowman', 'scout'];
  const tropas = tipos.map((tipo, i) => soldado('u' + String(i), tipo, 0, gx + 3 + i * 2, gy + 4, LESTE));
  const tela = abrirTela(0, gx + 7, gy + 4);
  const estado = step(com(campo, ...tropas), []);
  const grupos = estado.grupos!;
  const membros = tropas.map(u => u.id);
  tela.passo({ ...estado, grupos: { ...grupos, lista: [
    { ...grupos.lista[0]!, membros: membros.slice(0, 2) },
    { ...grupos.lista[1]!, membros: membros.slice(2) },
  ] } });
  function formas(tropa: string[]) {
    tela.quadro({ tropa });
    const achados: number[][] = [];
    tela.cena.traverse(o => {
      const g = (o as Mesh).geometry as InstancedBufferGeometry | undefined;
      if (!o.visible || !g?.getAttribute('iMais') || !g.getAttribute('iForma')) return;
      for (let i = 0; i < g.instanceCount; i++) {
        if (g.getAttribute('iForma').getW(i) === MARCA.anel) {
          const mais = g.getAttribute('iMais');
          achados.push([mais.getX(i), mais.getY(i)]);
        }
      }
    });
    return achados;
  }
  expect(formas(membros)).toEqual([[1, 2], [2, 1], [3, 2], [3, 1], [4, 1]]);
  expect(formas([membros[0]!])).toEqual([[0, 0]]);
  expect(formas([])).toEqual([]);
});
