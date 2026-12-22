// K-ENTREGA-SESSENTA-MINUTOS — uma hora na mesma aba, a mesma batalha recomecada, e depois dez trocas de mapa: o que nao pode crescer, medido sempre no
// mesmo estado, com o lixo recolhido. A primeira medida fica fora da comparacao: e nela que o jogo ainda esta montando o que vai reusar.
//   node tools/sertao/sessenta-minutos.mjs [--saida docs/propostas/evidencias/sessenta-minutos] [--placa rtx] [--minutos 60] [--cada 5]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { montarCenas } from './cenas-da-medida.mjs';
import { FASE } from './cenarios-sim.mjs';
import { caderno, doCommit, opcoes } from './foto.mjs';
import { recursosVivos } from './medida.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/sessenta-minutos'));
const minutos = Number(opcao('--minutos', '60'));
const cada = Number(opcao('--cada', '5'));
const VELOCIDADE = 3;
/** Quanto a batalha anda antes de recomecar, em segundos de relogio: do choque ao campo quase vazio. */
const BATALHA_S = 75;
const { falhas, afirmar } = caderno();
const FIXOS = ['geometrias', 'texturas', 'programas'];

const cenas = await montarCenas(RAIZ, ['combate-300'], 200);
const { estado } = cenas['combate-300'];
const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const daHora = []; const dasTrocas = [];
let placa = null; let passos = 0;
/** Recomeca a cena e espera ela assentar, parada, antes de medir. */
const recomecar = (aba) => aba.evaluate(async (s) => {
  const { laco, substituir, palco } = window.__sertao;
  laco.pausar(); substituir(s); palco.definirZoom(44); palco.centrarEm({ gx: 75, gy: 77 });
  for (let i = 0; i < 30; i += 1) await new Promise((r) => { window.requestAnimationFrame(r); });
}, estado);
try {
  const aba = await jogo.abrir(`?campanha=${FASE}&pausado`);
  placa = await lerPlaca(aba);
  await aba.keyboard.press('Escape');
  // o gesto que abre o audio: a hora inteira roda com som
  await aba.mouse.click(900, 500);
  await aba.evaluate((v) => { const { laco } = window.__sertao; while (laco.velocidade < v) laco.acelerar(); }, VELOCIDADE);
  const inicio = Date.now(); let proxima = 0;
  while (Date.now() - inicio < minutos * 60_000) {
    await recomecar(aba);
    if (Date.now() - inicio >= proxima * 60_000) { const m = { minuto: Number(((Date.now() - inicio) / 60_000).toFixed(1)), ...await recursosVivos(aba) }; daHora.push(m); proxima += cada; console.log(JSON.stringify({ ...m, som: m.som?.vozes })); }
    await aba.evaluate(() => { window.__sertao.laco.retomar(); });
    await aba.waitForTimeout(BATALHA_S * 1000);
    passos += await aba.evaluate(() => { const { laco, estado: ler } = window.__sertao; laco.pausar(); return ler().tick; }) - estado.tick;
  }
  await recomecar(aba);
  daHora.push({ minuto: Number(((Date.now() - inicio) / 60_000).toFixed(1)), ...await recursosVivos(aba) });
  await aba.close();

  // dez trocas de mapa pelo menu, na mesma aba e no mesmo perfil
  const troca = await jogo.abrir('?menu', { ate: '#menu-inicial button[data-acao="novo"]' });
  await troca.evaluate(() => { window.localStorage.setItem('cangaco.campanha', JSON.stringify({ vencidas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] })); });
  const apertar = async (seletor) => { const b = await troca.locator(seletor).first().boundingBox(); await troca.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await troca.mouse.down(); await troca.waitForTimeout(150); await troca.mouse.up(); };
  const FASES = [1, 8, 9, 1, 10, 4, 1, 6, 8, 1];
  for (const n of FASES) {
    await troca.goto(troca.url().replace(/\?.*$/, '?menu')); await troca.waitForSelector('#menu-inicial button[data-acao="novo"]');
    for (const s of ['#menu-inicial button[data-acao="novo"]', '#menu-inicial button[data-acao="campanha"]', `#menu-inicial button[data-acao="fase-${n}"]`, '#menu-inicial [data-tela="fase"] button[data-acao="comecar"]']) await apertar(s);
    await troca.waitForFunction(() => window.__cangaco?.pronto === true && window.__sertao !== undefined, null, { timeout: 90_000 });
    await troca.keyboard.press('Escape');
    // no mesmo passo em toda visita: a fase comeca, anda ate o passo 30 e para
    await troca.evaluate(async () => { const { laco, estado: ler } = window.__sertao; laco.pausar(); if (ler().tick < 30) laco.avancar(30 - ler().tick); for (let i = 0; i < 30; i += 1) await new Promise((r) => { window.requestAnimationFrame(r); }); });
    const m = { fase: n, ...await recursosVivos(troca) }; dasTrocas.push(m); console.log(JSON.stringify({ ...m, som: undefined }));
  }
  await troca.close();
} finally { await jogo.fechar(); }

const [, segunda, ...resto] = daHora; const ultima = resto.at(-1);
afirmar(ultima !== undefined, `${daHora.length} medidas em ${daHora.at(-1)?.minuto} minutos, ${passos} passos`);
if (ultima !== undefined) {
  afirmar(ultima.minuto >= minutos, `a hora inteira: ${ultima.minuto} de ${minutos} minutos`);
  for (const c of FIXOS) afirmar(ultima[c] === segunda[c], `${c}: ${segunda[c]} e ${ultima[c]}`);
  afirmar(ultima.nosDoDom <= segunda.nosDoDom * 1.1, `nos do DOM: ${segunda.nosDoDom} e ${ultima.nosDoDom}`);
  afirmar(ultima.ouvintes <= segunda.ouvintes * 1.1, `ouvintes: ${segunda.ouvintes} e ${ultima.ouvintes}`);
  afirmar(ultima.heapMiB <= segunda.heapMiB * 1.1, `heap: ${segunda.heapMiB} e ${ultima.heapMiB} MiB`);
  afirmar(daHora.slice(2).some((m, i) => m.heapMiB <= daHora[i + 1].heapMiB), 'o heap nao cresce a cada medida');
  afirmar((ultima.som?.vozes.vivas ?? 0) <= (ultima.som?.vozes.pico ?? 0) && daHora.every((m) => (m.som?.vozes.vivas ?? 0) <= 20), `vozes vivas nas medidas: ${daHora.map((m) => m.som?.vozes.vivas).join(', ')}`);
}
for (const n of [1, 8]) {
  const visitas = dasTrocas.filter((m) => m.fase === n); const [a, b] = [visitas[0], visitas.at(-1)];
  for (const c of FIXOS) afirmar(a[c] === b[c], `fase ${n}, ${c}: ${a[c]} na primeira visita e ${b[c]} na ultima`);
  afirmar(b.heapMiB <= a.heapMiB * 1.1, `fase ${n}, heap: ${a.heapMiB} e ${b.heapMiB} MiB`);
}
afirmar(jogo.erros.length === 0, `${jogo.erros.length} erros no console ${jogo.erros[0] ?? ''}`);
mkdirSync(pasta, { recursive: true });
writeFileSync(path.join(pasta, 'sessenta-minutos.json'), `${JSON.stringify({ ...doCommit(), navegador: jogo.versao, placa, velocidade: VELOCIDADE, minutos: daHora.at(-1)?.minuto ?? 0, passos, daHora, trocas: dasTrocas, falhas }, null, 2)}\n`);
if (falhas.length > 0) process.exitCode = 1;
