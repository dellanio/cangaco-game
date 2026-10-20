/**
 * J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES, aceite 4: o harness enxerga divergencia. Uma gravacao com um comando alterado
 * SO na copia do Node faz o harness sair diferente de 0 e apontar o tick; sem a alteracao, sai 0 (o controle). So o
 * chromium aqui (a corrida dos quatro motores e `npm run determinismo`, aceite 2); a evidencia vai para um
 * diretorio temporario, sem escrever por cima da evidencia real.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const FIXTURE = 'tests/fixtures/gravacao-solo-referencia.json';

function rodar(extra: string[]): { status: number | null; stdout: string; stderr: string; saida: Record<string, unknown> } {
  const dir = mkdtempSync(join(tmpdir(), 'cangaco-determinismo-'));
  const saida = join(dir, 'saida.json');
  const r = spawnSync(process.execPath, ['tools/determinismo.js', FIXTURE, '--cada', '500', '--navegadores', 'chromium', ...extra], {
    encoding: 'utf8',
    env: { ...process.env, CANGACO_DETERMINISMO_SAIDA: saida },
  });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, saida: JSON.parse(readFileSync(saida, 'utf8')) as Record<string, unknown> };
}

describe('J-SAVE-DETERMINISMO — o harness enxerga divergencia', () => {
  it('controle: a mesma gravacao no Node e no Chromium sai 0 com os checkpoints iguais', () => {
    const r = rodar([]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.saida['iguais']).toBe(true);
    expect(r.saida['primeiroTickDivergente']).toBeNull();
  }, 180_000);

  it('um comando alterado so na copia do Node: sai diferente de 0 e aponta o tick', () => {
    const r = rodar(['--sabotar-no-node']);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/diverge do node no checkpoint do tick \d+/);
    expect(r.saida['iguais']).toBe(false);
    // o MoveUnits da fixture esta no tick 900: o primeiro checkpoint (a cada 500) que enxerga e o 1000 ou depois
    expect(r.saida['primeiroTickDivergente']).toBeGreaterThanOrEqual(900);
  }, 180_000);
});
