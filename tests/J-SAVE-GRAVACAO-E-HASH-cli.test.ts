/**
 * J-SAVE-GRAVACAO-E-HASH, aceite 6: `node tools/replay.js <fixture> --ate 3000 --cada 100` sai 0 e imprime
 * exatamente as linhas do `.hashes-atual.json` (os hashes do estado de hoje). Desde o M1 o estado tem campos novos
 * (`ladosHumanos`), entao a CLI nao imprime mais as linhas da BASE (`.hashes.json`, pre-M1): quem prova que o solo nao
 * mudou e o `tests/J-SAVE-LADO-DO-COMANDO.test.ts` (aceite 6), que compara a base sem os campos novos.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('J-SAVE-GRAVACAO-E-HASH — CLI replay', () => {
  it('aceite 6 — sai 0 e imprime exatamente as linhas da referencia atual', () => {
    const r = spawnSync(process.execPath, ['tools/replay.js', 'tests/fixtures/gravacao-solo-referencia.json', '--ate', '3000', '--cada', '100'], {
      encoding: 'utf8',
    });
    expect(r.status).toBe(0);
    const esperado = JSON.parse(readFileSync('tests/fixtures/gravacao-solo-referencia.hashes-atual.json', 'utf8')) as string[];
    expect(esperado).toHaveLength(30);
    expect(r.stdout.trim().split('\n')).toEqual(esperado);
  }, 120_000);

  it('sem arquivo, sai diferente de 0 com o uso', () => {
    const r = spawnSync(process.execPath, ['tools/replay.js'], { encoding: 'utf8' });
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/uso/);
  });
});
