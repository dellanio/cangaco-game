/**
 * I-TELA-ACUDE-NA-TELA — o Acude e a irrigacao na tela: a regra pura "nivel -> estado do sprite" e o
 * validador de `data/acude-visual.json`; e a partida do roteiro (a fazenda de um tile com um Acude cheio no
 * raio, e a Pedreira ja construida para a planta do Acude ficar liberada).
 */
import { describe, expect, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { gameData } from '../src/sim/data';
import { completarObra, LADO_DO_JOGADOR } from '../src/sim/state';
import type { GameState, PredioCompleto } from '../src/sim/state';
import { canPlace } from '../src/sim/placement';
import { acudeDaFazenda } from '../src/sim/acude';
import { salvar } from '../src/sim/save';

import { cenarioDeFazendaDeUmTile } from './helpers/producao-cenario';
import { gravarEvidencia } from './helpers/evidence';
const CAP = gameData.acude.capacidade;

describe('I-TELA-ACUDE-NA-TELA', () => {

  it('grava a partida do roteiro: a fazenda de um tile, o Acude cheio no raio dela, a Pedreira construida', () => {
    let s: GameState = cenarioDeFazendaDeUmTile();
    s = { ...s, tiposJaConstruidos: [...s.tiposJaConstruidos, 'quarry'] };
    const f1 = s.predios.porId['f1'] as PredioCompleto;
    let lugar: { gx: number; gy: number; d: number } | null = null;
    for (let gy = f1.gy - 10; gy <= f1.gy + 10; gy++) for (let gx = f1.gx - 10; gx <= f1.gx + 10; gx++) {
      const d = Math.hypot(gx - f1.gx, gy - f1.gy);
      if (d <= gameData.acude.raio_tiles - 1 && canPlace(s, 'reservoir', gx, gy).ok && (lugar === null || d < lugar.d)) lugar = { gx, gy, d };
    }
    expect(lugar).not.toBeNull();
    const def = gameData.predios.find((p) => p.id === 'reservoir')!;
    const a1 = { ...completarObra({ lado: LADO_DO_JOGADOR, id: 'a1', tipo: 'reservoir', gx: lugar!.gx, gy: lugar!.gy, estado: 'obra', hp: def.hp, obra: { faltam: {}, nivelamento: 0 } }, gameData) as PredioCompleto, agua: CAP };
    s = { ...s, predios: { porId: { ...s.predios.porId, a1 }, ordem: [...s.predios.ordem, 'a1'] } };
    expect(acudeDaFazenda(s, f1)).toBe('a1');
    const dir = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output';
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/I-TELA-ACUDE-NA-TELA.save.txt`, salvar(s));
    gravarEvidencia('I-TELA-ACUDE-NA-TELA', { acude: { gx: a1.gx, gy: a1.gy }, fazenda: { gx: f1.gx, gy: f1.gy } });
  });
});
