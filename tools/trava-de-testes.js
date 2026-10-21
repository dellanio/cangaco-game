#!/usr/bin/env node
'use strict';
// node tools/trava-de-testes.js <comando...> — roda o comando com a TRAVA DE TESTES entre worktrees
// (regra do operador, 2026-10-01; CLAUDE.md §13). Antes de rodar, confere a trava comum
// (`caminhoDaTrava`): se existe e nao esta abandonada (sem sinal de vida ha mais de 10 min), espera. Se nao existe, cria
// com a branch, o horario e o comando, roda, e apaga ao terminar, inclusive em falha e em Ctrl+C.
//
// Reentrante: quem segura a trava passa `CANGACO_TRAVA_DONO` aos filhos. O `verify` chama
// `npm run test`, e o filho nao pede a trava de novo (senao esperaria por si mesmo para sempre).
const { execSync, spawn } = require('child_process');
const crypto = require('crypto');
const { setTimeout: esperar } = require('timers/promises');
const { setInterval: repetir, clearInterval: pararDeRepetir } = require('timers');
const { SINAL_DE_VIDA_MS, LIMITE_DE_ABANDONO_MS, caminhoDaTrava, darSinalDeVida, tentarPegar, soltar } = require('./trava-regra.js');

const argumentos = process.argv.slice(2);
const comando = argumentos.join(' '); // apenas descricao da trava, nunca entrada de shell
if (comando === '') {
  console.error('uso: node tools/trava-de-testes.js <comando...>');
  process.exit(2);
}

/**
 * Os tempos da trava. `CANGACO_TRAVA_SINAL_MS` e `CANGACO_TRAVA_ABANDONO_MS` existem SO para o teste
 * do abandono rodar em segundos (tests/TRAVA-de-testes.test.ts); o uso normal e o do dado do script.
 */
const SINAL_MS = Number(process.env.CANGACO_TRAVA_SINAL_MS ?? SINAL_DE_VIDA_MS);
const ABANDONO_MS = Number(process.env.CANGACO_TRAVA_ABANDONO_MS ?? LIMITE_DE_ABANDONO_MS);
/** Intervalo entre as conferencias enquanto espera. Tempo de parede de ferramenta, nao de jogo. */
const ESPERA_ENTRE_TENTATIVAS_MS = Math.min(5000, Math.max(100, Math.floor(SINAL_MS / 2)));

function rodar(env) {
  let [executavel, ...args] = argumentos;
  // Os scripts npm locais sao shims .cmd no Windows; invoque os CLIs JS pelo Node,
  // sem cmd.exe e sem uma segunda interpretacao de aspas/metacaracteres.
  if (process.platform === 'win32') {
    const path = require('node:path');
    const nome = executavel.toLowerCase().replace(/\.cmd$/, '');
    if (nome === 'node') executavel = process.execPath;
    else if (nome === 'vitest') {
      args = [path.join(path.dirname(require.resolve('vitest/package.json')), 'vitest.mjs'), ...args];
      executavel = process.execPath;
    } else if (nome === 'npm' || nome === 'npx') {
      const npm = env.npm_execpath ?? path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
      args = [path.join(path.dirname(npm), `${nome}-cli.js`), ...args];
      executavel = process.execPath;
    }
  }
  const filho = spawn(executavel, args, { stdio: 'inherit', env });
  return new Promise((resolve, reject) => {
    filho.once('error', reject);
    filho.once('exit', (codigo, sinal) => resolve(codigo ?? (sinal ? 1 : 0)));
  });
}

function branch() {
  try { return execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim(); } catch { return '?'; }
}

async function principal() {
  if (process.env.CANGACO_TRAVA_DONO) return rodar(process.env); // ja dentro da trava

  const caminho = caminhoDaTrava();
  const id = crypto.randomUUID();
  const dono = { id, branch: branch(), diretorio: process.cwd(), comando, pid: process.pid, inicio: new Date().toISOString() };
  let avisado = '';
  for (;;) {
    const r = tentarPegar(caminho, dono, Date.now(), ABANDONO_MS);
    if (r.ok) break;
    const quem = r.dona === null ? 'trava ilegivel' : `${r.dona.branch} desde ${r.dona.inicio} (${r.dona.comando})`;
    if (quem !== avisado) {
      console.error(`trava de testes ocupada por ${quem}; esperando (${caminho})`);
      avisado = quem;
    }
    await esperar(ESPERA_ENTRE_TENTATIVAS_MS);
  }

  // o sinal de vida: enquanto o comando roda, a trava diz que o dono esta vivo
  const vida = repetir(() => darSinalDeVida(caminho, id, Date.now()), SINAL_MS);
  // solta em qualquer saida: fim normal, falha, Ctrl+C, encerramento pedido
  const liberar = () => { pararDeRepetir(vida); soltar(caminho, id); };
  process.on('exit', liberar);
  for (const sinal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) {
    process.on(sinal, () => { liberar(); process.exit(130); });
  }
  try {
    return await rodar({ ...process.env, CANGACO_TRAVA_DONO: id });
  } finally {
    liberar();
  }
}

principal().then((codigo) => process.exit(codigo), (e) => { console.error(e); process.exit(1); });
