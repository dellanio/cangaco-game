/**
 * J-COMBATE-TIMES-E-QUATRO-LADOS (M6, tarefa 1) — a pagina da medida: `?mapa=<id>&ticks=<n>`, roda `medirTicks` no motor do
 * navegador e deixa o resultado em `window.__resultado`. Sem Phaser, sem tela.
 */
import { medirTicks } from './medir';
import type { MedidaDeTick } from './medir';

interface Resultado {
  readonly ok: boolean;
  readonly motor: string;
  readonly medida?: MedidaDeTick;
  readonly erro?: string;
}

declare global {
  interface Window {
    __resultado?: Resultado;
  }
}

const q = new URLSearchParams(window.location.search);
const motor = window.navigator.userAgent;
// depois do `load`: a medida e um laco sincrono de minutos, e o `goto` do Playwright espera o `load`
window.setTimeout(() => {
  try {
    window.__resultado = { ok: true, motor, medida: medirTicks(q.get('mapa') ?? 'quatro-cantos', Number(q.get('ticks') ?? 18000), 7, q.get('semPaz') === '1') };
  } catch (e) {
    window.__resultado = { ok: false, motor, erro: String(e) };
  }
}, 100);
