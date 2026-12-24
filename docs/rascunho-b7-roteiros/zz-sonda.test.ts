import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { gameData } from '../src/sim/data';
import type { Command } from '../src/sim/commands';
import type { GameState, GrupoMilitar } from '../src/sim/state';
import { grupoDaUnidade } from '../src/sim/grupos';
import { step } from '../src/sim/tick';
import { campoAberto, campoVazio, com, OESTE, soldado } from './helpers/campo-de-batalha';
const LESTE = 2 as const;
it('sonda', () => {
  const base = campoVazio(); const canto = campoAberto(base, 30, 24);
  const em = (dx: number, dy: number) => ({ gx: canto.gx + 4 + dx, gy: canto.gy + 5 + dy });
  const nossos = Array.from({ length: 6 }, (_, i) => soldado(`a${i}`, 'militia', 0, em(6 + (i % 2), 0).gx, em(0, 5 + Math.floor(i / 2)).gy, LESTE));
  const linhas: string[] = []; let ruins = 0; let casos = 0;
  for (let semente = 1; semente <= 400; semente += 1) {
    const lados = [[13, 0], [0, -5], [10, 9], [-1, 8]] as const; const [bx, by] = lados[semente % 4] as readonly [number, number]; const dx = bx + (semente % 3); const dy = by;
    const deles = Array.from({ length: 5 }, (_, i) => soldado(`x${i}`, 'militia', 1, em(dx + (i % 2), 0).gx, em(0, 5 + dy + Math.floor(i / 2)).gy, OESTE));
    let s: GameState = { ...com(base, ...nossos, ...deles), rng: { seed: semente, cursor: 0 } };
    const manda = (...c: (Command & { lado?: number })[]) => { s = step(s, c, gameData); };
    manda({ type: 'MoveUnits', unidades: nossos.map((u) => u.id), destino: em(8, 6), direcao: LESTE, colunas: 2 });
    for (let i = 0; i < 40; i += 1) manda();
    manda({ type: 'AttackUnit', unidades: deles.map((u) => u.id), alvo: `a${semente % 6}`, lado: 1 });
    let fim = -1;
    for (let i = 0; i < 900; i += 1) {
      manda();
      const v = s.unidades.ordem; const nossosVivos = v.filter((id) => id.startsWith('a')); const delesVivos = v.filter((id) => id.startsWith('x'));
      if (nossosVivos.length === 0) break;
      if (delesVivos.length > 0) continue;
      const g = grupoDaUnidade(s, nossosVivos[0] as string) as GrupoMilitar;
      if (g.arrumando === undefined && g.agressores === undefined && g.ordem === undefined && nossosVivos.every((id) => s.unidades.porId[id]?.fsm === 'ocioso')) {
        casos += 1; fim = i;
        for (let k = 0; k < 30; k += 1) manda();
        const h = nossosVivos.map((id) => s.unidades.porId[id]).filter((u) => u !== undefined);
        const g2 = grupoDaUnidade(s, nossosVivos[0] as string) as GrupoMilitar;
        if (h.some((u) => u.direcao !== g2.direcao)) { ruins += 1; linhas.push(`semente ${semente} t ${s.tick} fim ${fim} g ${JSON.stringify({ l: g2.lugar, d: g2.direcao, m: g2.membros })} ${JSON.stringify(h.map((u) => [u.id, u.gx, u.gy, u.direcao, u.fsm]))}`); }
        break;
      }
    }
  }
  writeFileSync('test-output/sonda-fileira.txt', `${ruins} de ${casos}\n${linhas.join('\n')}\n`);
}, 600000);
