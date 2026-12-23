// K-ENTREGA-PROVA-SE-REPETE — a prova que passou uma vez passa de novo no mesmo conteudo, e a medida diz em que placa rodou.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { arvoreLimpaSalvo } from '../tools/sertao/arvore-limpa.mjs';
import { placaCerta } from '../tools/sertao/navegador.mjs';

const raiz = mkdtempSync(path.join(tmpdir(), 'prova-se-repete-'));
const git = (...a: string[]): string => execFileSync('git', a, { cwd: raiz, encoding: 'utf8' });
const gravar = (arquivo: string, texto: string): void => { mkdirSync(path.dirname(path.join(raiz, arquivo)), { recursive: true }); writeFileSync(path.join(raiz, arquivo), texto); };
afterAll(() => { rmSync(raiz, { recursive: true, force: true }); });

describe('K-ENTREGA-PROVA-SE-REPETE', () => {
  it('a arvore sem a prova antiga esta limpa; com qualquer outra mudanca, nao', () => {
    const prova = 'provas/medida.json';
    git('init', '--quiet');
    gravar(prova, '{}'); gravar('jogo.ts', 'a'); gravar('provas/outra.json', '{}');
    git('add', '.');
    git('-c', 'user.name=teste', '-c', 'user.email=teste@exemplo.invalid', '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'base');
    const limpa = (): boolean => arvoreLimpaSalvo(raiz, prova);
    expect(limpa()).toBe(true);
    // o que o registro faz: apaga a prova antiga, e o medidor escreve a nova
    rmSync(path.join(raiz, prova));
    expect(limpa(), 'prova apagada').toBe(true);
    expect(arvoreLimpaSalvo(raiz, path.join(raiz, prova)), 'caminho inteiro').toBe(true);
    gravar(prova, '{"nova":true}');
    expect(limpa(), 'prova escrita').toBe(true);
    gravar('jogo.ts', 'b');
    expect(limpa(), 'outro arquivo mudado').toBe(false);
    git('checkout', '--', 'jogo.ts');
    gravar('provas/nova.json', '{}');
    expect(limpa(), 'outro arquivo novo').toBe(false);
    rmSync(path.join(raiz, 'provas/nova.json'));
    rmSync(path.join(raiz, 'provas/outra.json'));
    expect(limpa(), 'outra prova apagada').toBe(false);
  }, 30_000);

  it('a placa lida tem de ser a pedida; desconhecida ou por programa nunca serve', () => {
    const rtx = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU (0x00002560) Direct3D11 vs_5_0 ps_5_0, D3D11)';
    const radeon = 'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)';
    expect([placaCerta('rtx', rtx), placaCerta('radeon', radeon)]).toEqual([true, true]);
    expect([placaCerta('radeon', rtx), placaCerta('rtx', radeon)]).toEqual([false, false]);
    for (const p of ['rtx', 'radeon']) for (const lida of ['desconhecida', '', 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))', 'Microsoft Basic Render Driver']) expect(placaCerta(p, lida), `${p}: ${lida}`).toBe(false);
  });
});
