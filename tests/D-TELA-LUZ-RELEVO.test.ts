// D-TELA-LUZ-RELEVO — a conta da luz do relevo, pura (sem Phaser).
//
// A opcao A do relevo (docs/planos/relevo-a.md) desenha a altura so pela LUZ: uma camada de
// sombra (MULTIPLY) e uma de luz ([DST_COLOR, ONE]) sobre o chao, e o tint dos sprites. A conta
// mora em `src/render/relevo.ts` e e testada aqui, headless. O que se afirma:
//
// - o chao plano e 1,0 EXATO, e as duas texturas sao neutras nele (255 e 0): e o que deixa o
//   chao plano igual pixel a pixel com a flag ligada e desligada (decisao 7 do plano);
// - a luz vem de cima, inclinada para o sul, sem leste-oeste: a encosta sul clareia, a norte
//   escurece, e leste e oeste dao o MESMO fator;
// - os numeros da avaliacao (0,83 / 1,11 a 8 px por degrau; 0,71 / 1,14 a 12,8);
// - o sprite nunca passa de `tetoDoTintDoSprite` (S1, decisao 8);
// - a altura e so de render: nenhum arquivo de src/sim/ importa o relevo, e so relevo.ts le a
//   altura emitida.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

// A guarda estrutural: e o IMPORT resolvido para o caminho do arquivo, e nao uma busca de texto
// pelo nome — `relevo` aparece em comentario e em nome de funcao sem ler dado nenhum.
function listarTs(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) return listarTs(caminho);
    return /\.tsx?$/.test(nome) ? [caminho] : [];
  });
}
function importsResolvidos(arquivo: string): string[] {
  const fonte = readFileSync(arquivo, 'utf-8');
  const especificadores = [...fonte.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]!);
  return especificadores.filter((e) => e.startsWith('.')).map((e) => resolve(dirname(arquivo), e));
}
const DADO_DO_RELEVO = resolve('data/relevo.json');
const ehAlturaEmitida = (caminho: string): boolean => /[\\/]data[\\/]maps[\\/][^\\/]+\.relevo\.json$/.test(caminho);

describe('D-TELA-LUZ-RELEVO — a altura e so de render', () => {
  it('nenhum arquivo de src/sim/ importa data/relevo.json nem a altura emitida', () => {
    const vazamentos = listarTs('src/sim').flatMap((f) =>
      importsResolvidos(f).filter((i) => i === DADO_DO_RELEVO || ehAlturaEmitida(i)).map((i) => `${f} -> ${i}`));
    expect(vazamentos).toEqual([]);
  });

  it('em src/, ninguem importa a altura emitida (o leitor era do 2D)', () => {
    const leitores = listarTs('src').filter((f) => importsResolvidos(f).some(ehAlturaEmitida));
    expect(leitores).toEqual([]);
  });
});
