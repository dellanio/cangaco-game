import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

import { validarInterface } from '../tools/data-rules.js';
import { ARQUIVOS, ARQUIVOS_DA_INTERFACE } from '../tools/data-schema.js';

const config = JSON.parse(readFileSync('data/agua.json', 'utf8')) as {
  periodo: number; variantes: string[];
};
const carregar = (nomes: readonly string[]) => Object.fromEntries(nomes.map((nome) =>
  [nome, JSON.parse(readFileSync(`data/${nome}.json`, 'utf8'))]));

describe('D-TELA-AGUA-VIVA — agua pelo tick', () => {

  it('o dado e de interface e a regra reprova periodo e variante invalidos', () => {
    expect(ARQUIVOS_DA_INTERFACE).toContain('agua');
    expect(ARQUIVOS).not.toContain('agua');
    const jogo = carregar(ARQUIVOS);
    const ui = carregar(ARQUIVOS_DA_INTERFACE);
    const erros = (entrada: Record<string, unknown>) => validarInterface(jogo, entrada)
      .filter((erro: string) => erro.startsWith('interface/agua'));
    expect(erros(ui)).toEqual([]);
    expect(erros({ ...ui, agua: { ...config, periodo: 0 } }).length).toBeGreaterThan(0);
    expect(erros({ ...ui, agua: { ...config, periodo: -1 } }).length).toBeGreaterThan(0);
    expect(erros({ ...ui, agua: { ...config, variantes: ['padrao', 'v1', 'v2', 'nao-existe'] } }).length)
      .toBeGreaterThan(0);
  });
});
