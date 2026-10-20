/**
 * O servidor de salas EMPACOTADO (`vite build` do `server/`, em `test-output/`): e o que abre o `juiz-worker.js` numa
 * `worker_thread` de verdade (o servidor rodando do codigo-fonte usa o juiz em processo). Cada teste que precisa do
 * worker empacota para uma pasta propria e limpa no fim.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { criarServidor } from '../../server/src/principal';

const RAIZ = path.resolve(__dirname, '..', '..');

export async function empacotarServidor(nome: string): Promise<{ fabrica: typeof criarServidor; limpar(): void }> {
  const pasta = path.join(RAIZ, 'test-output', nome);
  rmSync(pasta, { recursive: true, force: true });
  mkdirSync(pasta, { recursive: true });
  execFileSync(process.execPath, [path.join(RAIZ, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--config', 'vite.config.mts', '--outDir', pasta, '--emptyOutDir'], {
    cwd: path.join(RAIZ, 'server'), stdio: 'ignore',
  });
  if (!existsSync(path.join(pasta, 'juiz-worker.js'))) throw new Error('o bundle do servidor nao tem o juiz-worker.js');
  // o `server/package.json` (type: module) faz isto na maquina; aqui o bundle mora em test-output/
  writeFileSync(path.join(pasta, 'package.json'), '{"type":"module"}');
  const modulo = (await import(/* @vite-ignore */ pathToFileURL(path.join(pasta, 'principal.js')).href)) as { criarServidor: typeof criarServidor };
  return { fabrica: modulo.criarServidor, limpar: () => { rmSync(pasta, { recursive: true, force: true }); } };
}
