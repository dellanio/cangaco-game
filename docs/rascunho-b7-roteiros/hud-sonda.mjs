// texto cortado, partido ou coberto na barra, nas duas resolucoes; e a ajuda e o jornal, que a foto nao mostrou
import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { mkdirSync } from 'node:fs';
const [raiz, pasta] = process.argv.slice(2); mkdirSync(pasta, { recursive: true });
const { abrirJogo } = await import(pathToFileURL(`${raiz}/tools/sertao/navegador.mjs`).href);
const { sossegar } = await import(pathToFileURL(`${raiz}/tools/sertao/foto.mjs`).href);
const jogo = await abrirJogo({ placa: 'rtx', largura: 1366, altura: 768, raiz });
try {
  const aba = await jogo.abrir('?pausado'); await sossegar(aba);
  const foto = (n) => aba.screenshot({ path: path.join(pasta, `sonda-${n}.jpg`), type: 'jpeg', quality: 88 });
  const le = () => aba.evaluate(() => { const a = document.getElementById('ajuda'); const r = a.getBoundingClientRect(); const no = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { hidden: a.hidden, caixa: [r.x, r.y, r.width, r.height], noMeio: no && (no.id || no.tagName), foco: document.activeElement?.tagName + '#' + document.activeElement?.id, jornal: document.getElementById('jornal-icone').hidden }; });
  console.log('antes', JSON.stringify(await le()));
  await aba.keyboard.press('h'); await aba.waitForTimeout(300); console.log('h', JSON.stringify(await le())); await foto('ajuda');
  await aba.keyboard.press('Escape'); await aba.waitForTimeout(200); console.log('esc', JSON.stringify(await le()));
} finally { await jogo.fechar(); }
