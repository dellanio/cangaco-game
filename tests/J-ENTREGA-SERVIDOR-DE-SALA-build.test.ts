/**
 * J-ENTREGA-SERVIDOR-DE-SALA (M4), aceite 5 — `npm run build:servidor` gera o jogo com caminhos ABSOLUTOS (aberto em
 * `/sala/X`, `./assets/...` apontaria para `/sala/assets/...`), e o servidor compila sem erro. O teste roda o MESMO
 * comando do script (o `vite build ...` antes do `&&`), com a saida num diretorio temporario: nao toca o `dist/` de
 * ninguem. Tirar o `--base=/` do script reprova este teste.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import pacote from '../package.json';

const RAIZ = path.resolve(__dirname, '..');
const VITE = path.join(RAIZ, 'node_modules', 'vite', 'bin', 'vite.js');
const TETO = 240_000;

describe('J-ENTREGA-SERVIDOR-DE-SALA — aceite 5: o build do servidor', () => {
  it('o build do script build:servidor escreve o index.html com src="/ e href="/ (nada relativo)', () => {
    const script = (pacote.scripts as Record<string, string>)['build:servidor'] ?? '';
    const comandoDoVite = script.split('&&')[0]?.trim() ?? '';
    expect(comandoDoVite.startsWith('vite build')).toBe(true);
    const argumentos = comandoDoVite.split(/\s+/).slice(1); // build --base=/ --manifest
    const saida = mkdtempSync(path.join(tmpdir(), 'cangaco-build-servidor-'));
    try {
      execFileSync(process.execPath, [VITE, ...argumentos, '--outDir', saida, '--emptyOutDir'], { cwd: RAIZ, stdio: 'ignore' });
      const html = readFileSync(path.join(saida, 'index.html'), 'utf8');
      const locais = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1] ?? '').filter((u) => !/^(https?:|data:)/.test(u));
      expect(locais.length).toBeGreaterThan(0);
      expect(html).toContain('src="/');
      for (const u of locais) expect(u.startsWith('/')).toBe(true);
    } finally {
      rmSync(saida, { recursive: true, force: true });
    }
  }, TETO);

  it('o servidor compila sem erro (tsc) e empacota em dist/principal.js (vite)', () => {
    execFileSync(process.execPath, [path.join(RAIZ, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit', '-p', path.join(RAIZ, 'server', 'tsconfig.json')], { cwd: RAIZ, stdio: 'pipe' });
    const saida = mkdtempSync(path.join(tmpdir(), 'cangaco-servidor-dist-'));
    try {
      execFileSync(process.execPath, [VITE, 'build', '--config', 'vite.config.mts', '--outDir', saida, '--emptyOutDir'], { cwd: path.join(RAIZ, 'server'), stdio: 'ignore' });
      expect(existsSync(path.join(saida, 'principal.js'))).toBe(true);
      const js = readFileSync(path.join(saida, 'principal.js'), 'utf8');
      expect(js).toContain('from "ws"');
    } finally {
      rmSync(saida, { recursive: true, force: true });
    }
  }, TETO);
});
