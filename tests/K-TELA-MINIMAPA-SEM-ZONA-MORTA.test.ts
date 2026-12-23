// K-TELA-MINIMAPA-SEM-ZONA-MORTA — o que se escreve por cima do minimapa nao engole o clique que e dele.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const estilo = readFileSync('src/ui/estilo.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** Todas as declaracoes das regras cujo seletor cita a classe dentro do minimapa. */
const declaracoes = (classe: string): string => [...estilo.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, seletor]) => seletor!.split(',').some((s) => s.trim() === `#minimapa .${classe}`)).map(([, , corpo]) => corpo).join('\n');

describe('K-TELA-MINIMAPA-SEM-ZONA-MORTA', () => {
  it.each([['o carimbo de pausa e velocidade', 'aviso-tempo', 'src/ui/aviso-tempo.ts'], ['o contador da paz', 'contador-de-paz', 'src/ui/contador-de-paz.ts']])('%s deixa o clique passar', (_nome, classe, fonte) => {
    // a classe do teste e a que a tela usa: renomeada la, o teste nao passa calado
    expect(readFileSync(fonte, 'utf8')).toContain(`className = '${classe}'`);
    expect(declaracoes(classe)).toMatch(/position:\s*absolute/);
    expect(declaracoes(classe)).toMatch(/pointer-events:\s*none/);
  });
});
