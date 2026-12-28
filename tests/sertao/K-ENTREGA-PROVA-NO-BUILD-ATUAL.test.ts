// K-ENTREGA-PROVA-NO-BUILD-ATUAL: a prova de tela so roda no build do codigo que esta na arvore.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FONTES, problemaDoBuild } from '../../tools/sertao/build-atual.mjs';

const RAIZ = path.resolve(import.meta.dirname, '../..');
const ler = (f: string): string => readFileSync(path.join(RAIZ, f), 'utf8');
const AGORA = { fontes: 'aaa', pagina: 'bbb' };

describe('K-ENTREGA-PROVA-NO-BUILD-ATUAL', () => {
  it.each([
    ['o mesmo codigo e a mesma pagina', { fontes: 'aaa', pagina: 'bbb' }, null],
    ['sem registro', null, /nao se sabe de que codigo/],
    ['as fontes mudaram depois do build', { fontes: 'zzz', pagina: 'bbb' }, /outro codigo/],
    ['a pasta foi trocada depois do registro', { fontes: 'aaa', pagina: 'zzz' }, /trocada depois/],
  ])('%s', (_nome, registro, esperado) => {
    const problema = problemaDoBuild('dist-sertao', registro, AGORA);
    if (esperado === null) expect(problema).toBeNull();
    else { expect(problema).toMatch(esperado); expect(problema).toContain('npm run build:sertao'); }
  });

  it('os tres builds deixam o registro, e so depois de conferidos', () => {
    const { scripts } = JSON.parse(ler('package.json')) as { scripts: Record<string, string> };
    expect(scripts['build:sertao']).toMatch(/conferir-build\.mjs && node tools\/sertao\/build-atual\.mjs dist-sertao$/);
    expect(scripts['build:three']).toMatch(/&& node tools\/sertao\/build-atual\.mjs dist-three$/);
    expect(scripts.build).toMatch(/conferir-dist\.js && node tools\/sertao\/build-atual\.mjs dist$/);
    expect(Object.keys(FONTES).sort()).toEqual(['dist', 'dist-sertao', 'dist-three']);
  });

  it.each(['tools/sertao/navegador.mjs', 'tools/sertao/paginas.mjs'])('%s confere antes de abrir o navegador', (f) => {
    const texto = ler(f);
    const confere = texto.indexOf('exigirBuildAtual(');
    expect(confere).toBeGreaterThan(0);
    expect(confere).toBeLessThan(texto.indexOf('chromium.launch('));
  });

  it('e entrada de toda prova que abre um build', () => {
    const { casos } = JSON.parse(ler('tools/sertao/casos.json')) as { casos: { id: string; entradas: string[] }[] };
    const abrem = casos.filter((c) => c.entradas.some((e) => e === 'tools/sertao/navegador.mjs' || e === 'tools/sertao/paginas.mjs'));
    expect(abrem.length).toBeGreaterThan(20);
    expect(abrem.filter((c) => !c.entradas.includes('tools/sertao/build-atual.mjs')).map((c) => c.id)).toEqual([]);
  });
});
