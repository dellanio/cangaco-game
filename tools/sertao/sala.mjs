// Uma partida de sala no build do sertao: sobe o servidor de salas do projeto, abre o saguao com o mouse e devolve a pagina na
// partida. Comum aos roteiros que precisam dos mapas de tres e quatro lados ou de aliados.
import { createRequire } from 'node:module';

const { subirServidorDeSalas, apertar } = createRequire(import.meta.url)('../shots/_sala.js');

export async function abrirServidor() {
  const { porta, filho } = await subirServidorDeSalas();
  return { endereco: `127.0.0.1:${porta}`, fechar() { filho.kill(); } };
}

/** `vagas`: o tipo de cada vaga alem da primeira ('ia-facil'...). `times`: o time de cada vaga, ou null. */
export async function abrirSala(jogo, servidor, { mapa, vagas, times = null, nevoaDividida = null }) {
  const aba = await jogo.abrir(`?sala=nova&servidor=${servidor.endereco}`, undefined, '#saguao-nome');
  await aba.fill('#saguao-nome', 'Ana');
  await apertar(aba, '[data-acao="criar-sala"]');
  await aba.waitForSelector('#saguao-link');
  await aba.selectOption('[data-campo="mapa"]', mapa);
  await aba.waitForFunction((n) => document.querySelectorAll('.saguao-vaga').length === n, vagas.length + 1);
  for (const [i, tipo] of vagas.entries()) {
    await aba.selectOption(`[data-vaga-tipo="${i + 1}"]`, tipo);
    await aba.waitForFunction(({ v, t }) => document.querySelector(`.saguao-vaga[data-vaga="${v}"]`)?.dataset.tipo === t, { v: i + 1, t: tipo });
  }
  if (times !== null) for (const [i, t] of times.entries()) await aba.selectOption(`[data-vaga-time="${i}"]`, t === null ? '' : String(t));
  if (nevoaDividida !== null && await aba.locator('[data-campo="nevoa"]').isChecked() !== nevoaDividida) {
    await apertar(aba, '[data-campo="nevoa"]');
    await aba.waitForFunction((d) => document.querySelector('[data-campo="nevoa"]').checked === d, nevoaDividida);
  }
  await apertar(aba, '[data-acao="pronto"]');
  await aba.waitForFunction(() => document.querySelector('[data-acao="comecar"]')?.getAttribute('aria-disabled') === 'false');
  await apertar(aba, '[data-acao="comecar"]');
  await aba.waitForFunction(() => window.__cangaco?.pronto === true && window.__sertao !== undefined, null, { timeout: 90_000 });
  return aba;
}
