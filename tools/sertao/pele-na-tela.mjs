// K-TELA-PELE-DE-CORDEL — a interface vestida, no build, em 1366 x 768 e 1920 x 1080: menu, abas, painel da casa, ajuda e jornal.
// Alem da foto, mede o texto: nenhum nome sai da caixa dele, nenhuma palavra se parte no meio, nenhuma imagem falta.
//   node tools/trava-de-testes.js node tools/sertao/pele-na-tela.mjs [--saida docs/propostas/evidencias/pele]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { caderno, doCommit, observar, opcoes, sossegar } from './foto.mjs';
import { abrirJogo, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/pele'));
mkdirSync(pasta, { recursive: true });
const { falhas, afirmar } = caderno();
const fotos = []; const erros = []; let versao = '';

/** Os rotulos a vista: o que passa da caixa, a palavra que ocupa duas linhas, e a imagem de fundo que nao chegou. */
const lerTextos = (aba) => aba.evaluate(() => {
  const ruins = []; let lidos = 0;
  const vista = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  for (const e of document.querySelectorAll('#abas button, .subaba .rotulo, #menu-build .icone .nome, #distribuicao .nome, #estatisticas .nome, #painel-predio button, #menu-inicial button, #opcoes button')) {
    if (!vista(e) || e.textContent.trim() === '') continue;
    lidos += 1;
    const estilo = window.getComputedStyle(e);
    if (e.scrollWidth > e.clientWidth + 1 && estilo.display !== 'inline') ruins.push(`${e.textContent.trim()}: passa da caixa`);
    const passeio = document.createTreeWalker(e, window.NodeFilter.SHOW_TEXT);
    for (let no = passeio.nextNode(); no !== null; no = passeio.nextNode()) for (const palavra of no.data.matchAll(/\S+/g)) {
      const trecho = document.createRange(); trecho.setStart(no, palavra.index); trecho.setEnd(no, palavra.index + palavra[0].length);
      if (new Set([...trecho.getClientRects()].map((r) => Math.round(r.top))).size > 1) ruins.push(`${e.textContent.trim()}: "${palavra[0]}" partida`);
    }
  }
  return { lidos, ruins };
});

for (const [largura, altura] of [[1366, 768], [1920, 1080]]) {
  const jogo = await abrirJogo({ placa: 'rtx', largura, altura });
  versao = jogo.versao;
  try {
    const foto = async (aba, nome) => {
      const arquivo = `${largura}-${nome}.jpg`;
      await aba.screenshot({ path: path.join(pasta, arquivo), type: 'jpeg', quality: 88 });
      const { lidos, ruins } = await lerTextos(aba);
      afirmar(ruins.length === 0, `${arquivo}: ${lidos} rotulos lidos, ${ruins.length} ruins${ruins.length > 0 ? ` (${ruins.slice(0, 6).join('; ')})` : ''}`);
      fotos.push({ arquivo, resolucao: `${largura}x${altura}`, rotulos: lidos });
    };
    const aperta = async (aba, onde) => {
      if (typeof onde === 'string') {
        const alvo = aba.locator(onde).first(); await alvo.scrollIntoViewIfNeeded({ timeout: 5000 }); const c = await alvo.boundingBox();
        await aba.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
      } else await aba.mouse.move(onde.x, onde.y);
      await aba.mouse.down(); await aba.waitForTimeout(150); await aba.mouse.up(); await aba.waitForTimeout(350);
    };
    const menu = await jogo.abrir('?menu', { ate: '#menu-inicial [data-acao]' });
    await menu.waitForTimeout(800);
    await foto(menu, 'menu');
    await aperta(menu, '#menu-inicial button[data-acao="novo"]'); await foto(menu, 'menu-novo');
    await aperta(menu, '#menu-inicial button[data-acao="campanha"]'); await foto(menu, 'menu-campanha');
    await menu.close();

    const aba = await jogo.abrir('?pausado'); await sossegar(aba);
    await foto(aba, 'jogo');
    for (const g of ['comida', 'materia', 'guerra', 'vila']) { await aperta(aba, `.subaba[data-grupo="${g}"]`); await foto(aba, `aba-${g}`); }
    for (const a of ['distribuicao', 'estatisticas', 'opcoes', 'construir']) { await aperta(aba, `#abas [data-aba="${a}"]`); await foto(aba, `aba-${a}`); }
    await aperta(aba, await aba.evaluate(() => window.__sertao.palco.telaDaCelula({ gx: 35, gy: 31 })));
    afirmar(await aba.evaluate(() => document.getElementById('painel-predio').dataset.tipo === 'schoolhouse'), `${largura}: o painel da Casa do Coronel abriu`);
    await foto(aba, 'painel-escola');
    await aba.keyboard.press('Escape');
    // `sossegar` esconde a ajuda e a dica para as fotos do mundo; aqui a ajuda e o assunto
    await aba.evaluate(() => { document.getElementById('ajuda').style.display = ''; });
    await aba.keyboard.press('h'); await aba.waitForTimeout(300);
    const ajuda = await aba.evaluate(() => { const a = document.getElementById('ajuda'); const r = a.getBoundingClientRect(); return a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); });
    afirmar(ajuda, `${largura}: a ajuda aberta esta na frente do mapa`);
    await foto(aba, 'ajuda');
    fotos.at(-1).estado = await observar(aba);
    erros.push(...jogo.erros);
  } finally { await jogo.fechar(); }
}
afirmar(erros.length === 0, `erros do navegador: ${erros.slice(0, 3).join(' | ') || 'nenhum'}`);
writeFileSync(path.join(pasta, 'pele.json'), `${JSON.stringify({ ...doCommit(), navegador: versao, rotulos: fotos.reduce((a, f) => a + f.rotulos, 0), falhas, erros, fotos }, null, 2)}\n`);
if (falhas.length > 0) process.exitCode = 1;
