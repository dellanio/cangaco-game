import { describe, expect, it } from 'vitest';
import dados from '../data/vento.json';
import manifesto from '../assets/manifest.json';
import tabelas from './helpers/especies-por-tile-cacto.json';
import { especiesDaVegetacao } from '../src/tela/crescimento';

import { validarVento } from '../tools/data-rules.js';

const entrada = manifesto.assets.find((a) => a.tipo === 'vegetacao' && a.id === 'tree')!;
const especies = especiesDaVegetacao(Object.keys(entrada.estados));
describe('D-TELA-CACTO-NO-VENTO (cacto quase parado e variacao por arvore)', () => {
  it('a tabela fixa cobre todas as especies e os dois subconjuntos', () => {
    expect(tabelas.map(t => t.especies)).toEqual([especies, especies.slice(1, 4), ['presente']]);
  });
  it('o dado atual passa a regra interface/vento', () => {
    const erros: string[] = []; validarVento(dados, erros); expect(erros).toEqual([]);
  });
  it.each<readonly [string, (d: typeof dados) => void]>([
    ['ausente', (d: typeof dados) => { Reflect.deleteProperty(d.especies, 'presente'); }],
    ['inventada', (d: typeof dados) => { Object.assign(d.especies, { inventada: { amplitude: 1, velocidade: 1 } }); }],
    ...['amplitude', 'velocidade'].flatMap((eixo) => [0, -0.1, 1.1, NaN, Infinity].map((valor) =>
      [`${eixo}=${valor}`, (d: typeof dados) => { Object.assign(d.especies.presente, { [eixo]: valor }); }] as const)),
    ...[-0.1, 0.5, NaN, Infinity].map((valor) => [`variacao=${valor}`, (d: typeof dados) => { d.variacaoPorArvore = valor; }] as const),
  ])('reprova %s', (_nome, alterar) => {
    const copia = structuredClone(dados); alterar(copia);
    const erros: string[] = []; validarVento(copia, erros);
    expect(erros.some((e) => e.startsWith('interface/vento:'))).toBe(true);
  });
});
