import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { cenarioDeFazenda } from './helpers/producao-cenario';
import { canPlowField, comOTileArado } from '../src/sim/campos';
import { gameData } from '../src/sim/data';
import { step } from '../src/sim/tick';
import { salvar } from '../src/sim/save';
import { tilesDaPorta } from '../src/sim/estradas';
import { direcaoDoTrabalho, acaoDaUnidade } from '../src/render/acao-de-unidade';

const dir = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output';
for (const [nome, dx] of [['l', 1], ['o', -1]] as const) {
  test('prepara Roceiro andando ' + nome + ' por plantio real, sem ordem militar ou FSM fabricada', () => {
    const inicial = cenarioDeFazenda();
    const u0 = inicial.unidades.porId['roceiro']!;
    const casa = inicial.predios.porId['f1']!;
    const portas = [...tilesDaPorta(casa, gameData)].sort((a, b) => a.gx - b.gx);
    // Posicao INICIAL numa porta real: a FSM continua a de ocupante do helper.
    const porta = (dx === 1 ? portas[0] : portas.at(-1))!;
    const base = { ...inicial,
      recursos: Object.fromEntries(Object.entries(inicial.recursos).filter(([, r]) => r.tipo !== 'corn')),
      unidades: { ...inicial.unidades, porId: { ...inicial.unidades.porId, [u0.id]: { ...u0, gx: porta.gx, gy: porta.gy } } },
    };
    const tile = [4, 5].map(d => ({ gx: porta.gx + dx * d, gy: porta.gy }))
      .find(t => canPlowField(base, 'corn', [t], gameData).ok);
    expect(tile, 'campo real livre no rumo ' + nome).toBeDefined();
    const planejado = { ...base, camposPlanejados: { ...base.camposPlanejados, [tile!.gx + ',' + tile!.gy]: 'corn' } };
    const arado = comOTileArado(planejado, tile!, gameData);
    if (arado === null) throw new Error('fixture: campo planejado nao foi arado');
    let s = arado;
    let capturou = false; let semeou = false;
    mkdirSync(dir, { recursive: true });
    for (let i = 0; i < 1200 && (!capturou || !semeou); i++) {
      s = step(s, []);
      const u = s.unidades.porId[u0.id]!;
      if (u.fsm === 'semeando') {
        semeou = true;
        expect(acaoDaUnidade(u, false, true)).toBe('trabalhar');
      }
      const trecho = u.fsmData.caminho?.slice(0, 2);
      if (capturou || trecho?.length !== 2 || !trecho.every((t, j) => t.gy === u.gy && t.gx === u.gx + dx * (j + 1))) continue;
      expect(u.fsm).toBe('indo_semear');
      writeFileSync(dir + '/ciclos-oito-roceiro-andar-' + nome + '.save.txt', salvar(s));
      writeFileSync(dir + '/ciclos-oito-roceiro-andar-' + nome + '.json', JSON.stringify({ id: u.id, gx: u.gx, gy: u.gy, tick: s.tick, campo: tile, portaInicial: porta }));
      capturou = true;
    }
    expect({ capturou, semeou }).toEqual({ capturou: true, semeou: true });
  });
}

test('prepara colheita frontal por tarefa e step reais, sem fabricar FSM', () => {
  const inicial = cenarioDeFazenda();
  const u0 = inicial.unidades.porId['roceiro']!;
  const casa = inicial.predios.porId['f1']!;
  // Porta central evita que o armazem vizinho encubra a ferramenta na comparacao.
  const porta = tilesDaPorta(casa, gameData)[1]!;
  const semMilho = { ...inicial, recursos: Object.fromEntries(Object.entries(inicial.recursos).filter(([, r]) => r.tipo !== 'corn')) };
  const campo = [1, 2, 3].map(d => ({ gx: porta.gx, gy: porta.gy + d }))
    .find(t => canPlowField(semMilho, 'corn', [t], gameData).ok);
  expect(campo).toBeDefined();
  // Campo MADURO inicial: quantidade do dado, nao o pousio inicial de quantidade zero.
  const milho = { tipo: 'corn', quantidade: gameData.recursos.tipos['corn']!.rendimentoPorTile };
  let s = { ...semMilho, recursos: { ...semMilho.recursos, [campo!.gx + ',' + campo!.gy]: milho },
    unidades: { ...inicial.unidades, porId: { ...inicial.unidades.porId, [u0.id]: { ...u0, gx: porta.gx, gy: porta.gy } } } };
  for (let i = 0; i < 1200 && s.unidades.porId[u0.id]!.fsm !== 'colhendo'; i++) s = step(s, []);
  const u = s.unidades.porId[u0.id]!;
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + '/colher-s-fixture-diagnostico.json', JSON.stringify({ porta, campo, milho, u, casa: s.predios.porId['f1'], jobs: s.jobs }));
  expect(u.fsm).toBe('colhendo'); expect(direcaoDoTrabalho(s, u)).toBe('s');
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + '/ciclos-oito-roceiro-colher-s.save.txt', salvar(s));
  writeFileSync(dir + '/ciclos-oito-roceiro-colher-s.json', JSON.stringify({ id: u.id, gx: u.gx, gy: u.gy, campo, tick: s.tick }));
});
