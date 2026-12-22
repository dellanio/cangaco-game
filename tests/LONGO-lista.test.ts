/**
 * A suite longa (decisoes do operador, 2026-09-30 e 2026-10-01): o filtro e pelo nome do arquivo.
 * Aqui a guarda de que o `verify` e a `test:longo` juntos cobrem todo arquivo de teste exatamente
 * uma vez, e de que nao sobrou a marca antiga no titulo (que agora nao tira ninguem de suite
 * nenhuma, e enganaria quem a lesse).
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';

const ARQUIVOS = readdirSync('tests').filter((f) => f.endsWith('.test.ts'));
const longos = ARQUIVOS.filter((f) => f.endsWith('.longo.test.ts'));

describe('suite longa — o filtro pelo nome do arquivo', () => {
  // os cinco primeiros (decisao do operador, 2026-09-30): o teste longo de um arquivo que tem o curto ao lado
  const COM_IRMAO = [
    'BUG-T-troca-mutua.longo.test.ts',
    'BUG-Y-refeicao-garantida.longo.test.ts',
    'C-IA-03b-peacetime-e-tropas.longo.test.ts',
    'D-TRANSPORTE-03-T2-oferta-demanda.longo.test.ts',
    'F-VIVO-e-ocioso.longo.test.ts',
  ];
  // I-ENTREGA-SUITE-MAIS-RAPIDA (decisao do operador, 2026-10-17): os 19 arquivos de 15 s ou mais, inteiros
  const INTEIROS = [
    'BUG-CIVIL-RECUA-NO-DESENHO.longo.test.ts', 'C-IA-02a-vila-da-ia.longo.test.ts', 'C-IA-02b-prefeito.longo.test.ts',
    'C-IA-02c-fome-da-ia.longo.test.ts', 'C-IA-04-terceiro-grupo.longo.test.ts', 'F-IA-DIFICULDADE.longo.test.ts',
    'F-REPL-a-toco-rebrota.longo.test.ts', 'F-REPL-b-modos.longo.test.ts', 'F-TERRENO-NEVOA-DESCOBERTO.longo.test.ts',
    'F09-sistema.longo.test.ts', 'F10-astar.longo.test.ts', 'F10-falhas.longo.test.ts', 'F19-cadeia-do-pao.longo.test.ts',
    'F19b-cadeia-da-carne.longo.test.ts', 'F20b-fome.longo.test.ts', 'I-COMBATE-CAMPANHA-JOGADA.longo.test.ts',
    'I-MOVIMENTO-COLISAO-CIVIL-LIGADA.longo.test.ts', 'I-TERRENO-DEZ-MAPAS-DA-CAMPANHA.longo.test.ts',
    'LOTE3-fases-quatro.longo.test.ts',
  ];

  // Fase K: testes novos que ja nascem longos (o ataque inteiro da IA em cada dificuldade; 150 de cada lado ate o fim; as dez fases ganhas e perdidas), nao mudados de suite
  const DA_FASE_K = [
    'K-IA-DIFICULDADES-LADO-A-LADO.longo.test.ts', 'K-COMBATE-FECHO-DA-BATALHA-GRANDE.longo.test.ts', 'K-ENTREGA-CAMPANHA-PELA-INTERFACE.longo.test.ts',
  ];

  it('ha os longos que o operador mandou (os cinco com o irmao curto e os dezenove inteiros) e os da Fase K', () => {
    expect(longos.sort()).toEqual([...COM_IRMAO, ...INTEIROS, ...DA_FASE_K].sort());
    for (const f of COM_IRMAO) expect(ARQUIVOS, f).toContain(f.replace('.longo.test.ts', '.test.ts'));
    for (const f of INTEIROS) expect(ARQUIVOS, f).not.toContain(f.replace('.longo.test.ts', '.test.ts'));
  });

  it('nenhum titulo carrega a marca antiga `[longo]`', () => {
    const marcados = ARQUIVOS.filter((f) => f !== 'LONGO-lista.test.ts' && readFileSync(`tests/${f}`, 'utf8').includes('[longo]'));
    expect(marcados).toEqual([]);
  });
});
