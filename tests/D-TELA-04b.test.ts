import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

import { ARQUIVOS, ARQUIVOS_DA_INTERFACE } from '../tools/data-schema.js';
import { validarInterface } from '../tools/data-rules.js';
import config from '../data/animacao-unidade.json';

describe('D-TELA-04b (animação por distância e tempo de jogo)', () => {
  it('configuração só de interface, com rejeição no funil real', () => {
    const ler = (nomes: readonly string[]) => Object.fromEntries(nomes.map((nome) => [nome, JSON.parse(readFileSync(`data/${nome}.json`, 'utf8'))]));
    const dados = ler(ARQUIVOS), interfaceUi = ler(ARQUIVOS_DA_INTERFACE);
    expect(ARQUIVOS).not.toContain('animacao-unidade');
    expect(validarInterface(dados, interfaceUi)).toEqual([]);
    for (const campo of ['saltoMaximoTiles', 'passoDaViradaTicks']) {
      expect(validarInterface(dados, { ...interfaceUi, 'animacao-unidade': { ...config, [campo]: 0 } }))
        .toContain(`interface/animacao-unidade: ${campo} precisa ser > 0`);
    }
  });
});
