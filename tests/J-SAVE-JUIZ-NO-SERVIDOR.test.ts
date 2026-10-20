/**
 * J-SAVE-JUIZ-NO-SERVIDOR (M5) — o servidor roda a propria copia de cada partida (uma `worker_thread` por sala) e e a
 * referencia do hash: quem difere recebe `desync` e a evidencia vai para `server/desyncs/<codigo>-<tick>.json`.
 *
 * O servidor deste teste e o BUNDLE (`vite build` do `server/`, em `test-output/`): e ele que abre o `juiz-worker.js` numa
 * `worker_thread` de verdade. Aceite 1: a decisao com tres lados por tabela (o mapa do sertao so tem 2 vagas, entao o caso
 * de tres clientes e a funcao pura) e, no servidor real 1x1, o cliente adulterado no tick 1 000 leva `desync`, e o arquivo de
 * desync reproduz o hash do juiz. Aceite 2: 20 salas 1x1 simultaneas; o numero de CPU e o atraso do juiz vao para
 * `test-output/J-SAVE-JUIZ-NO-SERVIDOR.json` como EVIDENCIA, nao como asserção (CLAUDE.md §8: medida de relogio nao entra em
 * `expect`); o que se afirma e o determinístico (todas as salas chegam ao fim do roteiro, sem desync nem erro).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { reproduzir } from '../src/gravacao';
import type { Gravacao } from '../src/gravacao';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { decidirDesync } from '../server/src/juiz-nucleo';
import type { criarServidor as TipoDoCriarServidor } from '../server/src/principal';
import { criarAmbiente } from './helpers/ambiente-de-sala';
import { gravarEvidencia } from './helpers/evidence';
// @ts-expect-error o roteiro de carga e CommonJS, sem tipos
import { rodarCarga } from '../tools/carga-do-juiz';

const RAIZ = path.resolve(__dirname, '..');
const TETO = 240_000;
const PASTA_DO_BUNDLE = path.join(RAIZ, 'test-output', 'juiz-no-servidor-bundle');

let fabrica: typeof TipoDoCriarServidor;

beforeAll(async () => {
  rmSync(PASTA_DO_BUNDLE, { recursive: true, force: true });
  mkdirSync(PASTA_DO_BUNDLE, { recursive: true });
  execFileSync(process.execPath, [path.join(RAIZ, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--config', 'vite.config.mts', '--outDir', PASTA_DO_BUNDLE, '--emptyOutDir'], {
    cwd: path.join(RAIZ, 'server'), stdio: 'ignore',
  });
  expect(existsSync(path.join(PASTA_DO_BUNDLE, 'juiz-worker.js'))).toBe(true);
  // o `server/package.json` (type: module) faz isto na maquina; aqui o bundle mora em test-output/
  writeFileSync(path.join(PASTA_DO_BUNDLE, 'package.json'), '{"type":"module"}');
  const modulo = (await import(/* @vite-ignore */ pathToFileURL(path.join(PASTA_DO_BUNDLE, 'principal.js')).href)) as { criarServidor: typeof TipoDoCriarServidor };
  fabrica = modulo.criarServidor;
}, TETO);

afterAll(() => {
  rmSync(PASTA_DO_BUNDLE, { recursive: true, force: true });
});

describe('J-SAVE-JUIZ-NO-SERVIDOR — a decisao do desync (R2), por tabela', () => {
  const humanos = [0, 1, 2];
  it('com tres lados, so o que difere do juiz e divergente e a partida segue para os outros dois', () => {
    const d = decidirDesync('aaaa', { 0: 'aaaa', 1: 'bbbb', 2: 'aaaa' }, humanos);
    expect(d.divergentes).toEqual([1]);
    expect(d.concordantes).toEqual([0, 2]);
    expect(d.parar).toBe(false);
  });
  it('com menos de dois de acordo, a partida para para todos', () => {
    expect(decidirDesync('aaaa', { 0: 'aaaa', 1: 'bbbb' }, [0, 1]).parar).toBe(true);
    expect(decidirDesync('aaaa', { 0: 'x', 1: 'y', 2: 'aaaa' }, humanos).parar).toBe(true);
  });
  it('sem divergencia nada acontece; lado que ainda nao mandou hash conta como de acordo', () => {
    const d = decidirDesync('aaaa', { 0: 'aaaa' }, humanos);
    expect(d.divergentes).toEqual([]);
    expect(d.parar).toBe(false);
    expect(decidirDesync('aaaa', { 0: 'aaaa', 1: 'aaaa', 2: 'aaaa' }, humanos).concordantes).toEqual(humanos);
  });
});

describe('J-SAVE-JUIZ-NO-SERVIDOR — aceite 1: o servidor real', () => {
  it('o cliente adulterado no tick 1 000 leva desync; o arquivo de desync tem a gravacao que reproduz o hash do juiz', async () => {
    const pasta = mkdtempSync(path.join(tmpdir(), 'cangaco-desyncs-'));
    const amb = await criarAmbiente({ pastaDeDesyncs: pasta }, fabrica);
    try {
      const { a, b, inicioA, inicioB, codigo } = await amb.salaIniciada();
      const A = amb.sessaoDoInicio(a, inicioA);
      const B = amb.sessaoDoInicio(b, inicioB);
      await amb.jogar([{ sessao: A.sessao, roteiro: () => [] }, { sessao: B.sessao, roteiro: () => [] }], 1000);
      expect(A.sessao.desync).toBeNull();
      expect(B.sessao.desync).toBeNull();
      // o estado do B e adulterado no tick 1 000 (so o B)
      B.sessao.substituir({ ...B.sessao.estado, proximoId: B.sessao.estado.proximoId + 7 });
      await amb.jogar([{ sessao: A.sessao, roteiro: () => [] }, { sessao: B.sessao, roteiro: () => [] }], 1100, 6000).catch(() => undefined);
      // 1x1: com um so lado de acordo a partida para para todos; o B (o adulterado) recebeu o desync do primeiro checkpoint depois
      await a.esperar('desync');
      await b.esperar('desync');
      expect(B.sessao.desync).toBe(1010);

      const arquivo = path.join(pasta, `${codigo}-1010.json`);
      for (let n = 0; n < 100 && !existsSync(arquivo); n += 1) await new Promise((r) => setTimeout(r, 50));
      const evidencia = JSON.parse(readFileSync(arquivo, 'utf8')) as { tick: number; hashDoJuiz: string; hashesPorLado: Record<string, string>; divergentes: number[]; gravacao: Gravacao };
      expect(evidencia.tick).toBe(1010);
      expect(evidencia.divergentes).toEqual([1]);
      expect(evidencia.hashesPorLado['0']).toBe(evidencia.hashDoJuiz);
      expect(evidencia.hashesPorLado['1']).not.toBe(evidencia.hashDoJuiz);
      const reproduzido = reproduzir(evidencia.gravacao, { ateTick: 1010, aCadaTicks: 1010, aoCheckpoint: () => undefined });
      expect(hashDoEstado(reproduzido)).toBe(evidencia.hashDoJuiz);
    } finally {
      await amb.fechar();
      rmSync(pasta, { recursive: true, force: true });
    }
  }, TETO);
});

describe('J-SAVE-JUIZ-NO-SERVIDOR — aceite 2: 20 salas simultaneas', () => {
  it('20 salas 1x1 chegam ao fim do roteiro sem desync nem erro; CPU e atraso do juiz vao para a evidencia', async () => {
    let relogio = 1000;
    const servidor = await fabrica({ porta: 0, agora: () => relogio });
    const cpu0 = process.cpuUsage();
    const t0 = Date.now();
    const SALAS = 20;
    const TICKS = 300;
    try {
      const resumo = await rodarCarga({
        url: `ws://127.0.0.1:${servidor.porta}/ws`, salas: SALAS, ticks: TICKS, ritmo: 0,
        aposRodada: () => { relogio += 100; },
      }) as { desyncs: number; erros: string[]; turnosPorSala: number[] };
      expect(resumo.desyncs).toBe(0);
      expect(resumo.erros).toEqual([]);
      for (const turnos of resumo.turnosPorSala) expect(turnos).toBeGreaterThanOrEqual(TICKS);
      const cpu = process.cpuUsage(cpu0);
      gravarEvidencia('J-SAVE-JUIZ-NO-SERVIDOR', {
        salas: SALAS, ticks: TICKS, ritmo: 'o mais rapido possivel (relogio do servidor injetado)', observacao: 'evidencia da corrida, nao asserção; as 20 salas x 6 000 ticks em tempo real (`node tools/carga-do-juiz.js`) e a medida da OCI',
        servidor: servidor.estatisticas(), cpuDoProcessoPrincipalMs: Math.round((cpu.user + cpu.system) / 1000), duracaoMs: Date.now() - t0,
      });
    } finally {
      await servidor.fechar();
    }
  }, TETO);
});
