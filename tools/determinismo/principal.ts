/**
 * J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES — a pagina do harness: baixa a gravacao (`?g=<url>&cada=<n>&ate=<n>`), roda
 * `reproduzir` no motor do navegador e deixa os checkpoints em `window.__resultado`. Sem Phaser, sem tela.
 */
import { reproduzir } from '../../src/gravacao';
import type { Gravacao } from '../../src/gravacao';

interface Resultado {
  readonly ok: boolean;
  readonly motor: string;
  readonly checkpoints: ReadonlyArray<readonly [number, string]>;
  readonly ms: number;
  readonly erro?: string;
}

declare global {
  interface Window {
    __resultado?: Resultado;
  }
}

async function rodar(): Promise<Resultado> {
  const q = new URLSearchParams(window.location.search);
  const url = q.get('g');
  const cada = Number(q.get('cada') ?? 500);
  const motor = window.navigator.userAgent;
  if (url === null) return { ok: false, motor, checkpoints: [], ms: 0, erro: 'faltou ?g=<gravacao>' };
  const gravacao = (await (await fetch(url)).json()) as Gravacao;
  const ate = Number(q.get('ate') ?? Math.max(0, ...gravacao.entradas.map((e) => e.tick)));
  const checkpoints: Array<readonly [number, string]> = [];
  const t0 = performance.now();
  reproduzir(gravacao, { ateTick: ate, aCadaTicks: cada, aoCheckpoint: (tick, hash) => checkpoints.push([tick, hash]) });
  return { ok: true, motor, checkpoints, ms: Math.round(performance.now() - t0) };
}

rodar().then(
  (r) => { window.__resultado = r; },
  (e: unknown) => { window.__resultado = { ok: false, motor: window.navigator.userAgent, checkpoints: [], ms: 0, erro: String(e) }; },
);
